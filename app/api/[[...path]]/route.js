import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import { registerUser, loginUser, getUserFromToken, verifyToken } from '@/lib/auth';
import { seedDemoRestaurant } from '@/lib/seedData';
import stripe, { PLANS, createCheckoutSession, createPortalSession, getOrCreatePrice } from '@/lib/stripe';
import { verifyOwnerCredentials, createOwnerToken, verifyOwnerToken, createImpersonationToken } from '@/lib/ownerAuth';

// Store SSE connections per restaurant
const restaurantClients = new Map();

// Notify clients of a specific restaurant
function notifyRestaurantClients(restaurantId, data) {
  const clients = restaurantClients.get(restaurantId) || new Set();
  clients.forEach(client => {
    try {
      client.enqueue(`data: ${JSON.stringify(data)}\n\n`);
    } catch (e) {
      clients.delete(client);
    }
  });
}

async function handleRequest(request, context) {
  const { params } = context;
  const pathSegments = params?.path || [];
  const path = '/' + pathSegments.join('/');
  const method = request.method;
  const url = new URL(request.url);

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (method === 'OPTIONS') {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
  }

  try {
    const db = await getDb();

    // Health check
    if (path === '/health' && method === 'GET') {
      return NextResponse.json({ status: 'ok', timestamp: new Date().toISOString() }, { headers: corsHeaders });
    }

    // ========== OWNER API ROUTES ==========
    
    // Owner Login
    if (path === '/owner/login' && method === 'POST') {
      const body = await request.json();
      const { email, password } = body;
      
      if (!verifyOwnerCredentials(email, password)) {
        return NextResponse.json({ error: 'Credenciais inválidas' }, { status: 401, headers: corsHeaders });
      }
      
      const token = createOwnerToken();
      return NextResponse.json({ success: true, token }, { headers: corsHeaders });
    }

    // Owner Me (verify session)
    if (path === '/owner/me' && method === 'GET') {
      const authHeader = request.headers.get('Authorization');
      if (!authHeader) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      const token = authHeader.replace('Bearer ', '');
      const owner = verifyOwnerToken(token);
      if (!owner) {
        return NextResponse.json({ error: 'Sessão expirada' }, { status: 401, headers: corsHeaders });
      }
      return NextResponse.json({ success: true, owner }, { headers: corsHeaders });
    }

    // Owner Stats
    if (path === '/owner/stats' && method === 'GET') {
      const authHeader = request.headers.get('Authorization');
      if (!authHeader || !verifyOwnerToken(authHeader.replace('Bearer ', ''))) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const now = new Date();
      const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      
      const totalRestaurants = await db.collection('restaurants').countDocuments();
      const newThisMonth = await db.collection('restaurants').countDocuments({
        createdAt: { $gte: firstOfMonth.toISOString() }
      });
      const activeSubscriptions = await db.collection('restaurants').countDocuments({
        stripeSubscriptionStatus: 'active'
      });
      const pendingSubscriptions = await db.collection('restaurants').countDocuments({
        stripeSubscriptionStatus: { $in: ['past_due', 'trialing'] }
      });
      const totalOrders = await db.collection('orders').countDocuments();
      const ordersThisMonth = await db.collection('orders').countDocuments({
        createdAt: { $gte: firstOfMonth.toISOString() }
      });
      
      return NextResponse.json({
        totalRestaurants,
        newThisMonth,
        activeSubscriptions,
        pendingSubscriptions,
        totalOrders,
        ordersThisMonth
      }, { headers: corsHeaders });
    }

    // Owner List Restaurants
    if (path === '/owner/restaurants' && method === 'GET') {
      const authHeader = request.headers.get('Authorization');
      if (!authHeader || !verifyOwnerToken(authHeader.replace('Bearer ', ''))) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const restaurants = await db.collection('restaurants').find({}).sort({ createdAt: -1 }).toArray();
      
      // Get owner emails for each restaurant
      const restaurantsWithOwners = await Promise.all(restaurants.map(async (r) => {
        const owner = await db.collection('users').findOne({ restaurantId: r.id });
        return {
          id: r.id,
          name: r.name,
          slug: r.slug,
          logo: r.logo,
          subscriptionStatus: r.stripeSubscriptionStatus || 'none',
          subscriptionPlan: r.subscriptionPlan,
          createdAt: r.createdAt,
          ownerEmail: owner?.email
        };
      }));
      
      return NextResponse.json(restaurantsWithOwners, { headers: corsHeaders });
    }

    // Owner Impersonate (access restaurant as admin)
    if (path === '/owner/impersonate' && method === 'POST') {
      const authHeader = request.headers.get('Authorization');
      if (!authHeader || !verifyOwnerToken(authHeader.replace('Bearer ', ''))) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const body = await request.json();
      const { restaurantId } = body;
      
      const restaurant = await db.collection('restaurants').findOne({ id: restaurantId });
      if (!restaurant) {
        return NextResponse.json({ error: 'Restaurante não encontrado' }, { status: 404, headers: corsHeaders });
      }
      
      const user = await db.collection('users').findOne({ restaurantId });
      if (!user) {
        return NextResponse.json({ error: 'Utilizador não encontrado' }, { status: 404, headers: corsHeaders });
      }
      
      const impersonationToken = createImpersonationToken(user.id, restaurantId);
      
      return NextResponse.json({
        success: true,
        token: impersonationToken,
        restaurant: {
          id: restaurant.id,
          name: restaurant.name,
          slug: restaurant.slug,
          logo: restaurant.logo
        },
        user: {
          id: user.id,
          email: user.email,
          name: user.name
        }
      }, { headers: corsHeaders });
    }

    // ========== END OWNER API ROUTES ==========

    // ========== DEMO ROUTE ==========
    // Cria restaurante demo automaticamente se não existir
    if (path === '/demo/setup' && (method === 'GET' || method === 'POST')) {
      const restaurantId = 'demo-restaurant-001';
      
      // Verifica se já existe pelo slug
      const existing = await db.collection('restaurants').findOne({ slug: 'demo' });
      console.log('Demo existing check:', existing);
      if (existing && existing.id) {
        return NextResponse.json({ success: true, message: 'Demo já existe', slug: 'demo', id: existing.id }, { headers: corsHeaders });
      }
      
      const userId = 'demo-user-001';
      
      // Criar restaurante demo
      const restaurant = {
        id: restaurantId,
        slug: 'demo',
        name: 'Restaurante Demonstração',
        description: 'Experimente o MozaEat - Sistema Digital para Restaurantes',
        logo: '🍽️',
        colorTheme: { primary: '#10b981', secondary: '#14b8a6' },
        settings: { currency: 'MZN', timezone: 'Africa/Maputo' },
        subscriptionActive: true,
        subscriptionPlan: 'gourmet',
        stripeSubscriptionStatus: 'active',
        ownerId: userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      // Criar user demo
      const user = {
        id: userId,
        email: 'demo@mozaeat.com',
        passwordHash: Buffer.from('demo123').toString('base64'),
        name: 'Demo Admin',
        restaurantId,
        role: 'owner',
        createdAt: new Date().toISOString()
      };
      
      // Criar categorias
      const categories = [
        { id: uuidv4(), restaurantId, name: 'Entradas', icon: '🥗', order: 1, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, name: 'Pratos Principais', icon: '🍖', order: 2, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, name: 'Bebidas', icon: '🥤', order: 3, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, name: 'Sobremesas', icon: '🍰', order: 4, createdAt: new Date().toISOString() },
      ];
      
      // Criar produtos - MENU COMPLETO
      const products = [
        // === ENTRADAS ===
        { id: uuidv4(), restaurantId, categoryId: categories[0].id, name: 'Salada Caesar', description: 'Alface romana, croutons crocantes, parmesão e molho caesar caseiro', price: 450, image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400', tags: ['vegetariano'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[0].id, name: 'Bruschetta Italiana', description: 'Pão italiano torrado com tomate fresco, manjericão e azeite', price: 380, image: 'https://images.unsplash.com/photo-1572695157366-5e585ab2b69f?w=400', tags: ['vegano'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[0].id, name: 'Carpaccio de Carne', description: 'Finas fatias de filé mignon com rúcula, parmesão e alcaparras', price: 620, image: 'https://images.unsplash.com/photo-1588168333986-5078d3ae3976?w=400', tags: ['sem_gluten', 'destaque'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[0].id, name: 'Camarão ao Alho', description: 'Camarões salteados no azeite com alho e ervas finas', price: 750, image: 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=400', tags: ['sem_gluten', 'destaque'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[0].id, name: 'Sopa de Legumes', description: 'Sopa cremosa com legumes frescos da época', price: 320, image: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400', tags: ['vegano', 'sem_gluten'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[0].id, name: 'Tábua de Queijos', description: 'Seleção de queijos artesanais com mel e nozes', price: 580, image: 'https://images.unsplash.com/photo-1452195100486-9cc805987862?w=400', tags: ['vegetariano'], available: true, createdAt: new Date().toISOString() },
        
        // === PRATOS PRINCIPAIS ===
        { id: uuidv4(), restaurantId, categoryId: categories[1].id, name: 'Picanha Grelhada', description: 'Picanha suculenta (400g) com arroz, farofa e vinagrete', price: 1450, image: 'https://images.unsplash.com/photo-1594041680534-e8c8cdebd659?w=400', tags: ['destaque', 'sem_gluten'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[1].id, name: 'Salmão Grelhado', description: 'Filé de salmão com legumes salteados e molho de maracujá', price: 1180, image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=400', tags: ['sem_gluten'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[1].id, name: 'Frango à Parmegiana', description: 'Peito de frango empanado com molho de tomate e queijo gratinado', price: 780, image: 'https://images.unsplash.com/photo-1632778149955-e80f8ceca2e8?w=400', tags: [], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[1].id, name: 'Moqueca de Peixe', description: 'Peixe fresco com leite de coco, dendê, tomate e coentro', price: 980, image: 'https://images.unsplash.com/photo-1534939561126-855b8675edd7?w=400', tags: ['sem_gluten', 'destaque'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[1].id, name: 'Costela no Bafo', description: 'Costela bovina cozida lentamente (600g) com mandioca', price: 1350, image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=400', tags: ['sem_gluten'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[1].id, name: 'Risoto de Camarão', description: 'Arroz arbóreo cremoso com camarões e açafrão', price: 890, image: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?w=400', tags: ['sem_gluten'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[1].id, name: 'Lasanha Bolonhesa', description: 'Camadas de massa fresca com molho bolonhesa e bechamel', price: 720, image: 'https://images.unsplash.com/photo-1574894709920-11b28e7367e3?w=400', tags: [], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[1].id, name: 'Espetada Mista', description: 'Espetos de carne, frango e linguiça com batata frita', price: 850, image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400', tags: ['sem_gluten'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[1].id, name: 'Bacalhau à Brás', description: 'Bacalhau desfiado com batata palha, ovos e azeitonas', price: 1100, image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400', tags: ['sem_gluten'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[1].id, name: 'Hambúrguer Artesanal', description: 'Burger 200g com queijo cheddar, bacon e molho especial', price: 650, image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400', tags: ['destaque'], available: true, createdAt: new Date().toISOString() },
        
        // === BEBIDAS ===
        { id: uuidv4(), restaurantId, categoryId: categories[2].id, name: 'Coca-Cola', description: 'Refrigerante Coca-Cola 350ml', price: 120, image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400', tags: [], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[2].id, name: 'Fanta Laranja', description: 'Refrigerante Fanta 350ml', price: 120, image: 'https://images.unsplash.com/photo-1624517452488-04869289c4ca?w=400', tags: [], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[2].id, name: 'Sprite', description: 'Refrigerante Sprite 350ml', price: 120, image: 'https://images.unsplash.com/photo-1625772299848-391b6a87d7b3?w=400', tags: [], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[2].id, name: 'Sumo de Laranja', description: 'Sumo natural de laranja 500ml', price: 200, image: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400', tags: ['vegano', 'sem_gluten'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[2].id, name: 'Sumo de Maracujá', description: 'Sumo natural de maracujá 500ml', price: 200, image: 'https://images.unsplash.com/photo-1546173159-315724a31696?w=400', tags: ['vegano', 'sem_gluten'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[2].id, name: 'Sumo de Manga', description: 'Sumo natural de manga 500ml', price: 220, image: 'https://images.unsplash.com/photo-1623065422902-30a2d299bbe4?w=400', tags: ['vegano', 'sem_gluten'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[2].id, name: 'Cerveja 2M', description: 'Cerveja moçambicana 2M 330ml', price: 150, image: 'https://images.unsplash.com/photo-1535958636474-b021ee887b13?w=400', tags: [], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[2].id, name: 'Cerveja Laurentina', description: 'Cerveja Laurentina Preta 330ml', price: 150, image: 'https://images.unsplash.com/photo-1608270586620-248524c67de9?w=400', tags: [], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[2].id, name: 'Água Mineral', description: 'Água mineral com ou sem gás 500ml', price: 80, image: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=400', tags: ['vegano'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[2].id, name: 'Vinho Tinto', description: 'Taça de vinho tinto da casa', price: 280, image: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=400', tags: ['vegano'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[2].id, name: 'Vinho Branco', description: 'Taça de vinho branco da casa', price: 280, image: 'https://images.unsplash.com/photo-1566995541428-f2246c17cda1?w=400', tags: ['vegano'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[2].id, name: 'Caipirinha', description: 'Caipirinha clássica de limão', price: 320, image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=400', tags: ['vegano'], available: true, createdAt: new Date().toISOString() },
        
        // === SOBREMESAS ===
        { id: uuidv4(), restaurantId, categoryId: categories[3].id, name: 'Petit Gâteau', description: 'Bolo de chocolate quente com centro cremoso e sorvete de baunilha', price: 450, image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400', tags: ['destaque'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[3].id, name: 'Pudim de Leite', description: 'Pudim cremoso tradicional com calda de caramelo', price: 280, image: 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400', tags: ['sem_gluten'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[3].id, name: 'Cheesecake', description: 'Cheesecake cremoso com calda de frutas vermelhas', price: 380, image: 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=400', tags: [], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[3].id, name: 'Mousse de Chocolate', description: 'Mousse aerada de chocolate belga', price: 320, image: 'https://images.unsplash.com/photo-1541783245831-57d6fb0926d3?w=400', tags: ['sem_gluten'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[3].id, name: 'Tiramisu', description: 'Clássico italiano com café, mascarpone e cacau', price: 420, image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=400', tags: [], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[3].id, name: 'Sorvete Artesanal', description: '3 bolas de sorvete (chocolate, baunilha ou morango)', price: 250, image: 'https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=400', tags: ['sem_gluten'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[3].id, name: 'Salada de Frutas', description: 'Frutas frescas da época com mel e granola', price: 220, image: 'https://images.unsplash.com/photo-1490474418585-ba9bad8fd0ea?w=400', tags: ['vegano', 'sem_gluten'], available: true, createdAt: new Date().toISOString() },
        { id: uuidv4(), restaurantId, categoryId: categories[3].id, name: 'Brownie com Sorvete', description: 'Brownie de chocolate com nozes e sorvete de creme', price: 380, image: 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=400', tags: ['destaque'], available: true, createdAt: new Date().toISOString() },
      ];
      
      // Criar mesas
      const tables = Array.from({ length: 10 }, (_, i) => ({
        id: uuidv4(),
        restaurantId,
        number: i + 1,
        status: 'available',
        createdAt: new Date().toISOString()
      }));
      
      // Inserir tudo
      await db.collection('restaurants').insertOne(restaurant);
      await db.collection('users').insertOne(user);
      await db.collection('categories').insertMany(categories);
      await db.collection('products').insertMany(products);
      await db.collection('tables').insertMany(tables);
      
      return NextResponse.json({ 
        success: true, 
        message: 'Demo criado com sucesso!',
        slug: 'demo'
      }, { headers: corsHeaders });
    }

    // ==================== AUTH ====================
    
    // Register
    if (path === '/auth/register' && method === 'POST') {
      const body = await request.json();
      const { name, email, password, restaurantName } = body;
      
      if (!name || !email || !password || !restaurantName) {
        return NextResponse.json({ error: 'Todos os campos são obrigatórios' }, { status: 400, headers: corsHeaders });
      }
      
      try {
        const result = await registerUser({ name, email, password, restaurantName });
        return NextResponse.json(result, { status: 201, headers: corsHeaders });
      } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 400, headers: corsHeaders });
      }
    }

    // Login
    if (path === '/auth/login' && method === 'POST') {
      const body = await request.json();
      const { email, password } = body;
      
      try {
        const result = await loginUser({ email, password });
        return NextResponse.json(result, { headers: corsHeaders });
      } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 401, headers: corsHeaders });
      }
    }

    // Get current user
    if (path === '/auth/me' && method === 'GET') {
      const authHeader = request.headers.get('Authorization');
      const token = authHeader?.replace('Bearer ', '');
      
      if (!token) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const user = await getUserFromToken(token);
      if (!user) {
        return NextResponse.json({ error: 'Token inválido' }, { status: 401, headers: corsHeaders });
      }
      
      return NextResponse.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role
        },
        restaurant: user.restaurant
      }, { headers: corsHeaders });
    }

    // ==================== PUBLIC ROUTES (by restaurant slug) ====================
    
    // Get restaurant by slug
    if (path.match(/^\/r\/[\w-]+$/) && method === 'GET') {
      const slug = pathSegments[1];
      const restaurant = await db.collection('restaurants').findOne({ slug });
      
      if (!restaurant) {
        return NextResponse.json({ error: 'Restaurante não encontrado' }, { status: 404, headers: corsHeaders });
      }
      
      return NextResponse.json({
        id: restaurant.id,
        name: restaurant.name,
        slug: restaurant.slug,
        description: restaurant.description,
        logo: restaurant.logo,
        colorTheme: restaurant.colorTheme
      }, { headers: corsHeaders });
    }

    // Get menu by restaurant slug
    if (path.match(/^\/r\/[\w-]+\/menu$/) && method === 'GET') {
      const slug = pathSegments[1];
      const restaurant = await db.collection('restaurants').findOne({ slug });
      
      if (!restaurant) {
        return NextResponse.json({ error: 'Restaurante não encontrado' }, { status: 404, headers: corsHeaders });
      }
      
      const categories = await db.collection('categories')
        .find({ restaurantId: restaurant.id })
        .sort({ order: 1 })
        .toArray();
      
      const products = await db.collection('products')
        .find({ restaurantId: restaurant.id, available: true })
        .toArray();
      
      const menu = categories.map(cat => ({
        ...cat,
        products: products.filter(p => p.categoryId === cat.id)
      }));
      
      return NextResponse.json({ restaurant, menu }, { headers: corsHeaders });
    }

    // Get table info by restaurant slug
    if (path.match(/^\/r\/[\w-]+\/mesa\/\d+$/) && method === 'GET') {
      const slug = pathSegments[1];
      const tableNumber = parseInt(pathSegments[3]);
      
      const restaurant = await db.collection('restaurants').findOne({ slug });
      if (!restaurant) {
        return NextResponse.json({ error: 'Restaurante não encontrado' }, { status: 404, headers: corsHeaders });
      }
      
      const table = await db.collection('tables').findOne({ 
        restaurantId: restaurant.id, 
        number: tableNumber 
      });
      
      if (!table) {
        return NextResponse.json({ error: 'Mesa não encontrada' }, { status: 404, headers: corsHeaders });
      }
      
      return NextResponse.json({ restaurant, table }, { headers: corsHeaders });
    }

    // Get orders for a specific table (Comanda Viva)
    if (path.match(/^\/r\/[\w-]+\/mesa\/\d+\/orders$/) && method === 'GET') {
      const slug = pathSegments[1];
      const tableNumber = parseInt(pathSegments[3]);
      
      const restaurant = await db.collection('restaurants').findOne({ slug });
      if (!restaurant) {
        return NextResponse.json({ error: 'Restaurante não encontrado' }, { status: 404, headers: corsHeaders });
      }
      
      const table = await db.collection('tables').findOne({ 
        restaurantId: restaurant.id, 
        number: tableNumber 
      });
      
      if (!table) {
        return NextResponse.json({ error: 'Mesa não encontrada' }, { status: 404, headers: corsHeaders });
      }
      
      // Get today's orders for this table (or orders with status != delivered in last 4 hours)
      const fourHoursAgo = new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString();
      const orders = await db.collection('orders')
        .find({ 
          restaurantId: restaurant.id, 
          tableNumber: tableNumber,
          createdAt: { $gte: fourHoursAgo }
        })
        .sort({ createdAt: -1 })
        .toArray();
      
      const total = orders.reduce((sum, order) => sum + order.total, 0);
      
      return NextResponse.json({ 
        orders, 
        total,
        table,
        restaurant: { name: restaurant.name, slug: restaurant.slug }
      }, { headers: corsHeaders });
    }

    // Call waiter or request bill
    if (path.match(/^\/r\/[\w-]+\/mesa\/\d+\/call$/) && method === 'POST') {
      const slug = pathSegments[1];
      const tableNumber = parseInt(pathSegments[3]);
      const body = await request.json();
      const { type, paymentMethod } = body; // type: 'waiter' | 'bill'
      
      const restaurant = await db.collection('restaurants').findOne({ slug });
      if (!restaurant) {
        return NextResponse.json({ error: 'Restaurante não encontrado' }, { status: 404, headers: corsHeaders });
      }
      
      const table = await db.collection('tables').findOne({ 
        restaurantId: restaurant.id, 
        number: tableNumber 
      });
      
      if (!table) {
        return NextResponse.json({ error: 'Mesa não encontrada' }, { status: 404, headers: corsHeaders });
      }
      
      // Create alert
      const alert = {
        id: uuidv4(),
        restaurantId: restaurant.id,
        tableNumber,
        type, // 'waiter' or 'bill'
        paymentMethod: type === 'bill' ? paymentMethod : null,
        status: 'pending',
        createdAt: new Date().toISOString()
      };
      
      await db.collection('alerts').insertOne(alert);
      
      // Notify kitchen/admin
      notifyRestaurantClients(restaurant.id, { 
        type: type === 'waiter' ? 'waiter_call' : 'bill_request', 
        alert 
      });
      
      return NextResponse.json(alert, { status: 201, headers: corsHeaders });
    }

    // Create order (public - by restaurant slug)
    if (path.match(/^\/r\/[\w-]+\/orders$/) && method === 'POST') {
      const slug = pathSegments[1];
      const body = await request.json();
      const { tableNumber, items } = body;
      
      const restaurant = await db.collection('restaurants').findOne({ slug });
      if (!restaurant) {
        return NextResponse.json({ error: 'Restaurante não encontrado' }, { status: 404, headers: corsHeaders });
      }
      
      const table = await db.collection('tables').findOne({ 
        restaurantId: restaurant.id, 
        number: tableNumber 
      });
      
      if (!table) {
        return NextResponse.json({ error: 'Mesa não encontrada' }, { status: 400, headers: corsHeaders });
      }
      
      // Get products and calculate totals
      const productIds = items.map(i => i.productId);
      const products = await db.collection('products')
        .find({ id: { $in: productIds }, restaurantId: restaurant.id })
        .toArray();
      
      const enrichedItems = items.map(item => {
        const product = products.find(p => p.id === item.productId);
        if (!product) throw new Error(`Produto não encontrado: ${item.productId}`);
        return {
          productId: item.productId,
          name: product.name,
          price: product.price,
          quantity: item.quantity,
          notes: item.notes || '',
          subtotal: product.price * item.quantity
        };
      });
      
      const total = enrichedItems.reduce((sum, item) => sum + item.subtotal, 0);
      
      const order = {
        id: uuidv4(),
        restaurantId: restaurant.id,
        tableId: table.id,
        tableNumber: table.number,
        items: enrichedItems,
        status: 'new',
        total,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      await db.collection('orders').insertOne(order);
      notifyRestaurantClients(restaurant.id, { type: 'new_order', order });
      
      return NextResponse.json(order, { status: 201, headers: corsHeaders });
    }

    // ==================== ADMIN ROUTES (protected) ====================
    
    // Helper to get authenticated restaurant
    const getAuthRestaurant = async () => {
      const authHeader = request.headers.get('Authorization');
      const token = authHeader?.replace('Bearer ', '');
      if (!token) return null;
      
      const payload = verifyToken(token);
      if (!payload || !payload.restaurantId) return null;
      
      return await db.collection('restaurants').findOne({ id: payload.restaurantId });
    };

    // SSE Stream for restaurant orders
    if (path === '/admin/orders/stream' && method === 'GET') {
      const authHeader = request.headers.get('Authorization');
      const token = authHeader?.replace('Bearer ', '');
      const payload = token ? verifyToken(token) : null;
      
      // Also allow query param for SSE (since headers can be tricky)
      const restaurantId = payload?.restaurantId || url.searchParams.get('restaurantId');
      
      if (!restaurantId) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const stream = new TransformStream();
      const writer = stream.writable.getWriter();
      const encoder = new TextEncoder();
      
      const controller = {
        enqueue: (data) => {
          writer.write(encoder.encode(data));
        }
      };
      
      if (!restaurantClients.has(restaurantId)) {
        restaurantClients.set(restaurantId, new Set());
      }
      restaurantClients.get(restaurantId).add(controller);
      
      writer.write(encoder.encode('data: {"type":"connected"}\n\n'));
      
      const pingInterval = setInterval(() => {
        try {
          writer.write(encoder.encode('data: {"type":"ping"}\n\n'));
        } catch (e) {
          clearInterval(pingInterval);
          restaurantClients.get(restaurantId)?.delete(controller);
        }
      }, 30000);
      
      request.signal.addEventListener('abort', () => {
        clearInterval(pingInterval);
        restaurantClients.get(restaurantId)?.delete(controller);
        writer.close();
      });

      return new Response(stream.readable, {
        headers: {
          ...corsHeaders,
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        },
      });
    }

    // Get alerts for restaurant (waiter calls, bill requests)
    if (path === '/admin/alerts' && method === 'GET') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const alerts = await db.collection('alerts')
        .find({ restaurantId: restaurant.id, status: 'pending' })
        .sort({ createdAt: -1 })
        .toArray();
      
      return NextResponse.json(alerts, { headers: corsHeaders });
    }

    // Dismiss alert
    if (path.match(/^\/admin\/alerts\/[\w-]+\/dismiss$/) && method === 'PATCH') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const alertId = pathSegments[2];
      
      const result = await db.collection('alerts').findOneAndUpdate(
        { id: alertId, restaurantId: restaurant.id },
        { $set: { status: 'dismissed', dismissedAt: new Date().toISOString() } },
        { returnDocument: 'after' }
      );
      
      if (!result) {
        return NextResponse.json({ error: 'Alerta não encontrado' }, { status: 404, headers: corsHeaders });
      }
      
      notifyRestaurantClients(restaurant.id, { type: 'alert_dismissed', alertId });
      
      return NextResponse.json(result, { headers: corsHeaders });
    }

    // Get orders for restaurant
    if (path === '/admin/orders' && method === 'GET') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const status = url.searchParams.get('status');
      const query = { restaurantId: restaurant.id };
      if (status) query.status = status;
      
      const orders = await db.collection('orders')
        .find(query)
        .sort({ createdAt: -1 })
        .toArray();
      
      return NextResponse.json(orders, { headers: corsHeaders });
    }

    // Update order (PUT /admin/orders/:id)
    if (path.match(/^\/admin\/orders\/[\w-]+$/) && method === 'PUT') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const orderId = pathSegments[2];
      const body = await request.json();
      const { status } = body;
      
      const validStatuses = ['new', 'preparing', 'ready', 'delivered'];
      if (status && !validStatuses.includes(status)) {
        return NextResponse.json({ error: 'Status inválido' }, { status: 400, headers: corsHeaders });
      }
      
      const updateData = { updatedAt: new Date().toISOString() };
      if (status) updateData.status = status;
      
      const result = await db.collection('orders').findOneAndUpdate(
        { id: orderId, restaurantId: restaurant.id },
        { $set: updateData },
        { returnDocument: 'after' }
      );
      
      if (!result) {
        return NextResponse.json({ error: 'Pedido não encontrado' }, { status: 404, headers: corsHeaders });
      }
      
      // Notify clients
      notifyRestaurantClients(restaurant.id, { type: 'order_updated', order: result });
      
      return NextResponse.json(result, { headers: corsHeaders });
    }

    // Update order status (PATCH - legacy)
    if (path.match(/^\/admin\/orders\/[\w-]+\/status$/) && method === 'PATCH') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const orderId = pathSegments[2];
      const body = await request.json();
      const { status } = body;
      
      const validStatuses = ['new', 'preparing', 'ready', 'delivered'];
      if (!validStatuses.includes(status)) {
        return NextResponse.json({ error: 'Status inválido' }, { status: 400, headers: corsHeaders });
      }
      
      const result = await db.collection('orders').findOneAndUpdate(
        { id: orderId, restaurantId: restaurant.id },
        { $set: { status, updatedAt: new Date().toISOString() } },
        { returnDocument: 'after' }
      );
      
      if (!result) {
        return NextResponse.json({ error: 'Pedido não encontrado' }, { status: 404, headers: corsHeaders });
      }
      
      notifyRestaurantClients(restaurant.id, { type: 'order_updated', order: result });
      
      return NextResponse.json(result, { headers: corsHeaders });
    }

    // Delete order
    if (path.match(/^\/admin\/orders\/[\w-]+$/) && method === 'DELETE') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const orderId = pathSegments[2];
      const result = await db.collection('orders').deleteOne({ 
        id: orderId, 
        restaurantId: restaurant.id 
      });
      
      if (result.deletedCount === 0) {
        return NextResponse.json({ error: 'Pedido não encontrado' }, { status: 404, headers: corsHeaders });
      }
      
      notifyRestaurantClients(restaurant.id, { type: 'order_deleted', orderId });
      
      return NextResponse.json({ success: true }, { headers: corsHeaders });
    }

    // ==================== ADMIN CRUD - Categories ====================
    
    // Get categories
    if (path === '/admin/categories' && method === 'GET') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const categories = await db.collection('categories')
        .find({ restaurantId: restaurant.id })
        .sort({ order: 1 })
        .toArray();
      
      return NextResponse.json(categories, { headers: corsHeaders });
    }

    // Create category
    if (path === '/admin/categories' && method === 'POST') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const body = await request.json();
      const { name, icon } = body;
      
      const lastCategory = await db.collection('categories')
        .findOne({ restaurantId: restaurant.id }, { sort: { order: -1 } });
      
      const category = {
        id: uuidv4(),
        restaurantId: restaurant.id,
        name,
        icon: icon || '📦',
        order: (lastCategory?.order || 0) + 1,
        createdAt: new Date().toISOString()
      };
      
      await db.collection('categories').insertOne(category);
      
      return NextResponse.json(category, { status: 201, headers: corsHeaders });
    }

    // Update category
    if (path.match(/^\/admin\/categories\/[\w-]+$/) && method === 'PUT') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const categoryId = pathSegments[2];
      const body = await request.json();
      
      const result = await db.collection('categories').findOneAndUpdate(
        { id: categoryId, restaurantId: restaurant.id },
        { $set: { ...body, updatedAt: new Date().toISOString() } },
        { returnDocument: 'after' }
      );
      
      if (!result) {
        return NextResponse.json({ error: 'Categoria não encontrada' }, { status: 404, headers: corsHeaders });
      }
      
      return NextResponse.json(result, { headers: corsHeaders });
    }

    // Delete category
    if (path.match(/^\/admin\/categories\/[\w-]+$/) && method === 'DELETE') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const categoryId = pathSegments[2];
      
      // Check if category has products
      const productsCount = await db.collection('products').countDocuments({ 
        categoryId, 
        restaurantId: restaurant.id 
      });
      
      if (productsCount > 0) {
        return NextResponse.json({ 
          error: 'Não é possível excluir categoria com produtos' 
        }, { status: 400, headers: corsHeaders });
      }
      
      await db.collection('categories').deleteOne({ 
        id: categoryId, 
        restaurantId: restaurant.id 
      });
      
      return NextResponse.json({ success: true }, { headers: corsHeaders });
    }

    // ==================== ADMIN CRUD - Products ====================
    
    // Get products
    if (path === '/admin/products' && method === 'GET') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const products = await db.collection('products')
        .find({ restaurantId: restaurant.id })
        .toArray();
      
      return NextResponse.json(products, { headers: corsHeaders });
    }

    // Create product
    if (path === '/admin/products' && method === 'POST') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const body = await request.json();
      const { categoryId, name, description, price, image, tags } = body;
      
      const product = {
        id: uuidv4(),
        restaurantId: restaurant.id,
        categoryId,
        name,
        description: description || '',
        price: parseFloat(price),
        image: image || '',
        tags: tags || [],
        available: true,
        createdAt: new Date().toISOString()
      };
      
      await db.collection('products').insertOne(product);
      
      return NextResponse.json(product, { status: 201, headers: corsHeaders });
    }

    // Update product
    if (path.match(/^\/admin\/products\/[\w-]+$/) && method === 'PUT') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const productId = pathSegments[2];
      const body = await request.json();
      
      if (body.price) body.price = parseFloat(body.price);
      
      const result = await db.collection('products').findOneAndUpdate(
        { id: productId, restaurantId: restaurant.id },
        { $set: { ...body, updatedAt: new Date().toISOString() } },
        { returnDocument: 'after' }
      );
      
      if (!result) {
        return NextResponse.json({ error: 'Produto não encontrado' }, { status: 404, headers: corsHeaders });
      }
      
      return NextResponse.json(result, { headers: corsHeaders });
    }

    // Toggle product availability
    if (path.match(/^\/admin\/products\/[\w-]+\/toggle$/) && method === 'PATCH') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const productId = pathSegments[2];
      const product = await db.collection('products').findOne({ 
        id: productId, 
        restaurantId: restaurant.id 
      });
      
      if (!product) {
        return NextResponse.json({ error: 'Produto não encontrado' }, { status: 404, headers: corsHeaders });
      }
      
      const result = await db.collection('products').findOneAndUpdate(
        { id: productId },
        { $set: { available: !product.available, updatedAt: new Date().toISOString() } },
        { returnDocument: 'after' }
      );
      
      return NextResponse.json(result, { headers: corsHeaders });
    }

    // Delete product
    if (path.match(/^\/admin\/products\/[\w-]+$/) && method === 'DELETE') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const productId = pathSegments[2];
      await db.collection('products').deleteOne({ 
        id: productId, 
        restaurantId: restaurant.id 
      });
      
      return NextResponse.json({ success: true }, { headers: corsHeaders });
    }

    // ==================== ADMIN - Tables ====================
    
    // Get tables
    if (path === '/admin/tables' && method === 'GET') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const tables = await db.collection('tables')
        .find({ restaurantId: restaurant.id })
        .sort({ number: 1 })
        .toArray();
      
      return NextResponse.json(tables, { headers: corsHeaders });
    }

    // Create table
    if (path === '/admin/tables' && method === 'POST') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const body = await request.json();
      const { number } = body;
      
      const existing = await db.collection('tables').findOne({ 
        restaurantId: restaurant.id, 
        number 
      });
      
      if (existing) {
        return NextResponse.json({ error: 'Mesa já existe' }, { status: 400, headers: corsHeaders });
      }
      
      const table = {
        id: uuidv4(),
        restaurantId: restaurant.id,
        number,
        status: 'available',
        createdAt: new Date().toISOString()
      };
      
      await db.collection('tables').insertOne(table);
      
      return NextResponse.json(table, { status: 201, headers: corsHeaders });
    }

    // Delete table
    if (path.match(/^\/admin\/tables\/[\w-]+$/) && method === 'DELETE') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const tableId = pathSegments[2];
      await db.collection('tables').deleteOne({ 
        id: tableId, 
        restaurantId: restaurant.id 
      });
      
      return NextResponse.json({ success: true }, { headers: corsHeaders });
    }

    // Update restaurant settings
    if (path === '/admin/restaurant' && method === 'PUT') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const body = await request.json();
      const { name, description, logo, colorTheme } = body;
      
      const result = await db.collection('restaurants').findOneAndUpdate(
        { id: restaurant.id },
        { $set: { name, description, logo, colorTheme, updatedAt: new Date().toISOString() } },
        { returnDocument: 'after' }
      );
      
      return NextResponse.json(result, { headers: corsHeaders });
    }

    // ==================== STRIPE / SUBSCRIPTION ROUTES ====================

    // Get available plans
    if (path === '/plans' && method === 'GET') {
      const plansArray = Object.values(PLANS).map(plan => ({
        id: plan.id,
        name: plan.name,
        description: plan.description,
        price: plan.price,
        features: plan.features,
        limits: plan.limits,
        popular: plan.popular || false
      }));
      return NextResponse.json(plansArray, { headers: corsHeaders });
    }

    // NEW: Checkout with Registration (payment first, then account creation)
    if (path === '/stripe/checkout-with-registration' && method === 'POST') {
      const body = await request.json();
      const { planId, restaurantName, name, email, password } = body;

      // Validate
      if (!planId || !PLANS[planId]) {
        return NextResponse.json({ error: 'Plano inválido' }, { status: 400, headers: corsHeaders });
      }
      if (!restaurantName || !name || !email || !password) {
        return NextResponse.json({ error: 'Todos os campos são obrigatórios' }, { status: 400, headers: corsHeaders });
      }
      if (password.length < 6) {
        return NextResponse.json({ error: 'Senha deve ter pelo menos 6 caracteres' }, { status: 400, headers: corsHeaders });
      }

      // Check if email already exists
      const existingUser = await db.collection('users').findOne({ email: email.toLowerCase() });
      if (existingUser) {
        return NextResponse.json({ error: 'Este email já está cadastrado. Faça login.' }, { status: 400, headers: corsHeaders });
      }

      try {
        // Create pending registration record
        const pendingId = uuidv4();
        await db.collection('pending_registrations').insertOne({
          id: pendingId,
          restaurantName,
          name,
          email: email.toLowerCase(),
          password, // Will be hashed when account is created
          planId,
          status: 'pending',
          createdAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24h expiry
        });

        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
        
        const session = await createCheckoutSession({
          customerId: null,
          restaurantId: pendingId, // Use pendingId temporarily
          planId,
          customerEmail: email,
          successUrl: `${baseUrl}/assinatura/sucesso?session_id={CHECKOUT_SESSION_ID}&pending=${pendingId}`,
          cancelUrl: `${baseUrl}/assinatura/cancelado`
        });

        return NextResponse.json({ 
          url: session.url,
          sessionId: session.id 
        }, { headers: corsHeaders });
      } catch (error) {
        console.error('Checkout with Registration Error:', error);
        return NextResponse.json({ error: 'Erro ao processar', details: error.message }, { status: 500, headers: corsHeaders });
      }
    }

    // Create Stripe Checkout Session (for existing users)
    if (path === '/stripe/create-checkout-session' && method === 'POST') {
      const authHeader = request.headers.get('Authorization');
      const token = authHeader?.replace('Bearer ', '');
      if (!token) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }
      
      const payload = verifyToken(token);
      if (!payload) {
        return NextResponse.json({ error: 'Token inválido' }, { status: 401, headers: corsHeaders });
      }

      const restaurant = await db.collection('restaurants').findOne({ id: payload.restaurantId });
      if (!restaurant) {
        return NextResponse.json({ error: 'Restaurante não encontrado' }, { status: 404, headers: corsHeaders });
      }

      // Get user email
      const user = await db.collection('users').findOne({ id: payload.userId });
      
      const body = await request.json();
      const { planId } = body;

      if (!planId || !PLANS[planId]) {
        return NextResponse.json({ error: 'Plano inválido' }, { status: 400, headers: corsHeaders });
      }

      try {
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
        
        const session = await createCheckoutSession({
          customerId: restaurant.stripeCustomerId || null,
          restaurantId: restaurant.id,
          planId,
          customerEmail: user?.email || null,
          successUrl: `${baseUrl}/assinatura/sucesso?session_id={CHECKOUT_SESSION_ID}`,
          cancelUrl: `${baseUrl}/assinatura/cancelado`
        });

        return NextResponse.json({ 
          url: session.url,
          sessionId: session.id 
        }, { headers: corsHeaders });
      } catch (error) {
        console.error('Stripe Checkout Error:', error);
        return NextResponse.json({ error: 'Erro ao criar sessão de pagamento', details: error.message }, { status: 500, headers: corsHeaders });
      }
    }

    // Verify subscription after checkout
    if (path === '/subscription/verify' && method === 'GET') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }

      const sessionId = url.searchParams.get('session_id');
      
      if (!sessionId) {
        return NextResponse.json({ error: 'Session ID required' }, { status: 400, headers: corsHeaders });
      }

      try {
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        
        return NextResponse.json({
          status: session.status,
          plan: session.metadata?.planId || restaurant.subscriptionPlan,
          customerId: session.customer
        }, { headers: corsHeaders });
      } catch (error) {
        return NextResponse.json({ error: 'Sessão não encontrada' }, { status: 404, headers: corsHeaders });
      }
    }

    // Get subscription completion data (for success page)
    if (path === '/subscription/complete' && method === 'GET') {
      const pendingId = url.searchParams.get('pending');
      
      if (pendingId) {
        const pending = await db.collection('pending_registrations').findOne({ id: pendingId });
        
        if (pending) {
          return NextResponse.json({
            email: pending.email,
            restaurantName: pending.restaurantName,
            name: pending.name,
            status: pending.status
          }, { headers: corsHeaders });
        }
      }
      
      return NextResponse.json({ status: 'not_found' }, { headers: corsHeaders });
    }

    // Get subscription status
    if (path === '/subscription/status' && method === 'GET') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }

      const plan = PLANS[restaurant.subscriptionPlan] || null;
      
      return NextResponse.json({
        active: restaurant.subscriptionActive || false,
        plan: restaurant.subscriptionPlan || 'none',
        planDetails: plan,
        expiresAt: restaurant.subscriptionExpiresAt || null,
        stripeCustomerId: restaurant.stripeCustomerId || null,
        stripeSubscriptionId: restaurant.stripeSubscriptionId || null
      }, { headers: corsHeaders });
    }

    // Create Stripe Portal Session (manage subscription)
    if (path === '/stripe/portal' && method === 'POST') {
      const restaurant = await getAuthRestaurant();
      if (!restaurant) {
        return NextResponse.json({ error: 'Não autorizado' }, { status: 401, headers: corsHeaders });
      }

      if (!restaurant.stripeCustomerId) {
        return NextResponse.json({ error: 'Nenhuma assinatura encontrada' }, { status: 400, headers: corsHeaders });
      }

      try {
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
        const session = await createPortalSession(
          restaurant.stripeCustomerId,
          `${baseUrl}/admin/dashboard`
        );

        return NextResponse.json({ url: session.url }, { headers: corsHeaders });
      } catch (error) {
        console.error('Stripe Portal Error:', error);
        return NextResponse.json({ error: 'Erro ao criar portal' }, { status: 500, headers: corsHeaders });
      }
    }

    // Stripe Webhook
    if (path === '/stripe/webhook' && method === 'POST') {
      const body = await request.text();
      const sig = request.headers.get('stripe-signature');
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

      let event;

      try {
        if (webhookSecret) {
          event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
        } else {
          // For development without webhook secret
          event = JSON.parse(body);
        }
      } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return NextResponse.json({ error: 'Webhook Error' }, { status: 400, headers: corsHeaders });
      }

      // Handle the event
      switch (event.type) {
        case 'checkout.session.completed': {
          const session = event.data.object;
          const { restaurantId, planId } = session.metadata || {};
          
          if (restaurantId) {
            const plan = PLANS[planId] || PLANS.gourmet;
            
            // Check if this is a new registration (pending) or existing restaurant
            const pendingRegistration = await db.collection('pending_registrations').findOne({ id: restaurantId });
            
            if (pendingRegistration) {
              // NEW REGISTRATION - Create restaurant and user from pending data
              const { hashPassword } = await import('@/lib/auth');
              const newRestaurantId = uuidv4();
              const userId = uuidv4();
              const slug = pendingRegistration.restaurantName
                .toLowerCase()
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '');

              // Create restaurant
              const restaurant = {
                id: newRestaurantId,
                slug: `${slug}-${newRestaurantId.substring(0, 6)}`,
                name: pendingRegistration.restaurantName,
                description: '',
                logo: '',
                colorTheme: { primary: '#10b981', secondary: '#14b8a6' },
                settings: { currency: 'MZN', timezone: 'Africa/Maputo' },
                ownerId: userId,
                stripeCustomerId: session.customer,
                stripeSubscriptionId: session.subscription,
                subscriptionPlan: planId,
                subscriptionStatus: 'active',
                subscriptionActive: true,
                subscriptionLimits: plan.limits,
                subscriptionExpiresAt: null,
                trialEndsAt: null,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
              };

              // Create user
              const user = {
                id: userId,
                email: pendingRegistration.email,
                passwordHash: hashPassword(pendingRegistration.password),
                name: pendingRegistration.name,
                restaurantId: newRestaurantId,
                role: 'owner',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
              };

              // Create default tables
              const tables = Array.from({ length: 10 }, (_, i) => ({
                id: uuidv4(),
                restaurantId: newRestaurantId,
                number: i + 1,
                status: 'available',
                createdAt: new Date().toISOString()
              }));

              await db.collection('restaurants').insertOne(restaurant);
              await db.collection('users').insertOne(user);
              await db.collection('tables').insertMany(tables);

              // Update pending registration with actual restaurant ID
              await db.collection('pending_registrations').updateOne(
                { id: restaurantId },
                { 
                  $set: { 
                    status: 'completed', 
                    actualRestaurantId: newRestaurantId,
                    completedAt: new Date().toISOString() 
                  } 
                }
              );

              console.log(`NEW ACCOUNT CREATED: ${pendingRegistration.email} - Restaurant: ${restaurant.name} - Plan: ${planId}`);
            } else {
              // EXISTING RESTAURANT - Just update subscription
              await db.collection('restaurants').updateOne(
                { id: restaurantId },
                {
                  $set: {
                    stripeCustomerId: session.customer,
                    stripeSubscriptionId: session.subscription,
                    subscriptionPlan: planId,
                    subscriptionActive: true,
                    subscriptionStatus: 'active',
                    subscriptionLimits: plan.limits,
                    subscriptionExpiresAt: null,
                    updatedAt: new Date().toISOString()
                  }
                }
              );
              console.log(`Subscription activated for existing restaurant ${restaurantId} - Plan: ${planId}`);
            }
          }
          break;
        }

        case 'customer.subscription.updated': {
          const subscription = event.data.object;
          const { restaurantId, planId } = subscription.metadata || {};
          
          if (restaurantId) {
            const plan = PLANS[planId] || PLANS.starter;
            const isActive = ['active', 'trialing'].includes(subscription.status);
            
            await db.collection('restaurants').updateOne(
              { id: restaurantId },
              {
                $set: {
                  subscriptionStatus: subscription.status,
                  subscriptionActive: isActive,
                  subscriptionPlan: planId,
                  subscriptionLimits: plan.limits,
                  subscriptionExpiresAt: subscription.cancel_at ? new Date(subscription.cancel_at * 1000).toISOString() : null,
                  updatedAt: new Date().toISOString()
                }
              }
            );
          }
          break;
        }

        case 'customer.subscription.deleted': {
          const subscription = event.data.object;
          const { restaurantId } = subscription.metadata || {};
          
          if (restaurantId) {
            await db.collection('restaurants').updateOne(
              { id: restaurantId },
              {
                $set: {
                  subscriptionActive: false,
                  subscriptionStatus: 'canceled',
                  subscriptionExpiresAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString()
                }
              }
            );
            console.log(`Subscription canceled for restaurant ${restaurantId}`);
          }
          break;
        }

        case 'invoice.payment_failed': {
          const invoice = event.data.object;
          const customerId = invoice.customer;
          
          // Find restaurant by customer ID
          const restaurant = await db.collection('restaurants').findOne({ stripeCustomerId: customerId });
          if (restaurant) {
            await db.collection('restaurants').updateOne(
              { id: restaurant.id },
              {
                $set: {
                  subscriptionStatus: 'past_due',
                  updatedAt: new Date().toISOString()
                }
              }
            );
            console.log(`Payment failed for restaurant ${restaurant.id}`);
          }
          break;
        }

        default:
          console.log(`Unhandled event type: ${event.type}`);
      }

      return NextResponse.json({ received: true }, { headers: corsHeaders });
    }

    // 404 for unknown routes
    return NextResponse.json({ error: 'Rota não encontrada', path }, { status: 404, headers: corsHeaders });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor', details: error.message },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function GET(request, context) {
  return handleRequest(request, context);
}

export async function POST(request, context) {
  return handleRequest(request, context);
}

export async function PUT(request, context) {
  return handleRequest(request, context);
}

export async function PATCH(request, context) {
  return handleRequest(request, context);
}

export async function DELETE(request, context) {
  return handleRequest(request, context);
}

export async function OPTIONS(request, context) {
  return handleRequest(request, context);
}
