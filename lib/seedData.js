import { v4 as uuidv4 } from 'uuid';
import { getDb } from './db';

export async function seedDemoRestaurant() {
  const db = await getDb();
  
  // Check if demo restaurant already exists
  const existing = await db.collection('restaurants').findOne({ slug: 'brasserie-central' });
  if (existing) {
    console.log('Demo restaurant already exists');
    return existing;
  }
  
  const restaurantId = 'demo-restaurant-001';
  const userId = 'demo-user-001';
  
  // Create demo restaurant
  const restaurant = {
    id: restaurantId,
    slug: 'brasserie-central',
    name: 'Restaurante Demo',
    description: 'Experimente o MozaEat - Sistema Digital para Restaurantes',
    logo: '🍽️',
    colorTheme: {
      primary: '#10b981',
      secondary: '#14b8a6'
    },
    settings: {
      currency: 'MZN',
      timezone: 'Africa/Maputo'
    },
    subscriptionActive: true,
    subscriptionPlan: 'gourmet',
    ownerId: userId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  // Create demo user
  const user = {
    id: userId,
    email: 'admin@brasserie.com',
    passwordHash: Buffer.from('admin123').toString('base64'),
    name: 'Admin Brasserie',
    restaurantId,
    role: 'owner',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  // Create categories
  const categories = [
    { id: uuidv4(), restaurantId, name: 'Entradas', icon: '🥗', order: 1 },
    { id: uuidv4(), restaurantId, name: 'Pratos Principais', icon: '🍖', order: 2 },
    { id: uuidv4(), restaurantId, name: 'Massas', icon: '🍝', order: 3 },
    { id: uuidv4(), restaurantId, name: 'Bebidas', icon: '🥤', order: 4 },
    { id: uuidv4(), restaurantId, name: 'Sobremesas', icon: '🍰', order: 5 },
  ];
  
  // Create products with tags
  const products = [
    // Entradas
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[0].id,
      name: 'Bruschetta Italiana',
      description: 'Pão italiano crocante com tomate, manjericão e azeite extra virgem',
      price: 24.90,
      image: 'https://images.unsplash.com/photo-1572695157366-5e585ab2b69f?w=400',
      tags: ['vegano', 'destaque'],
      available: true,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[0].id,
      name: 'Carpaccio de Carne',
      description: 'Finas fatias de filé mignon com rúcula, parmesão e molho especial',
      price: 42.90,
      image: 'https://images.unsplash.com/photo-1588168333986-5078d3ae3976?w=400',
      tags: ['sem_gluten', 'destaque'],
      available: true,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[0].id,
      name: 'Bolinho de Bacalhau (6 un)',
      description: 'Bolinhos crocantes de bacalhau servidos com aioli',
      price: 32.90,
      image: 'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=400',
      tags: [],
      available: true,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[0].id,
      name: 'Salada Caesar Vegana',
      description: 'Alface romana, croutons, molho caesar vegano e tofu grelhado',
      price: 28.90,
      image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400',
      tags: ['vegano', 'sem_gluten'],
      available: true,
      createdAt: new Date().toISOString()
    },
    // Pratos Principais
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[1].id,
      name: 'Picanha na Brasa',
      description: 'Picanha grelhada (400g) com arroz, farofa e vinagrete',
      price: 89.90,
      image: 'https://images.unsplash.com/photo-1594041680534-e8c8cdebd659?w=400',
      tags: ['sem_gluten', 'destaque'],
      available: true,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[1].id,
      name: 'Salmão Grelhado',
      description: 'Filé de salmão com legumes salteados e molho de maracujá',
      price: 72.90,
      image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=400',
      tags: ['sem_gluten'],
      available: true,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[1].id,
      name: 'Frango à Parmegiana',
      description: 'Peito de frango empanado com molho de tomate, queijo gratinado',
      price: 49.90,
      image: 'https://images.unsplash.com/photo-1632778149955-e80f8ceca2e8?w=400',
      tags: [],
      available: true,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[1].id,
      name: 'Moqueca de Palmito',
      description: 'Moqueca vegana com palmito, leite de coco e dendê',
      price: 54.90,
      image: 'https://images.unsplash.com/photo-1534939561126-855b8675edd7?w=400',
      tags: ['vegano', 'sem_gluten', 'destaque'],
      available: true,
      createdAt: new Date().toISOString()
    },
    // Massas
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[2].id,
      name: 'Lasanha Bolonhesa',
      description: 'Camadas de massa fresca com molho bolonhesa e bechamel',
      price: 54.90,
      image: 'https://images.unsplash.com/photo-1574894709920-11b28e7367e3?w=400',
      tags: [],
      available: true,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[2].id,
      name: 'Spaghetti Carbonara',
      description: 'Massa al dente com bacon, ovos, parmesão e pimenta',
      price: 46.90,
      image: 'https://images.unsplash.com/photo-1612874742237-6526221588e3?w=400',
      tags: [],
      available: true,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[2].id,
      name: 'Gnocchi ao Pesto',
      description: 'Nhoque de batata com molho pesto de manjericão fresco',
      price: 44.90,
      image: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=400',
      tags: ['vegano'],
      available: true,
      createdAt: new Date().toISOString()
    },
    // Bebidas
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[3].id,
      name: 'Refrigerante Lata',
      description: 'Coca-Cola, Guaraná ou Sprite',
      price: 7.90,
      image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400',
      tags: ['vegano'],
      available: true,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[3].id,
      name: 'Sumo Natural 500ml',
      description: 'Laranja, Limão, Maracujá ou Abacaxi',
      price: 12.90,
      image: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400',
      tags: ['vegano', 'sem_gluten'],
      available: true,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[3].id,
      name: 'Água Mineral 500ml',
      description: 'Com ou sem gás',
      price: 5.90,
      image: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=400',
      tags: ['vegano', 'sem_gluten'],
      available: true,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[3].id,
      name: 'Vinho Tinto Taça',
      description: 'Cabernet Sauvignon, safra especial',
      price: 28.90,
      image: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=400',
      tags: ['vegano', 'sem_gluten', 'destaque'],
      available: true,
      createdAt: new Date().toISOString()
    },
    // Sobremesas
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[4].id,
      name: 'Petit Gâteau',
      description: 'Bolo de chocolate com centro cremoso, sorvete de creme',
      price: 28.90,
      image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400',
      tags: ['destaque'],
      available: true,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[4].id,
      name: 'Pudim de Leite',
      description: 'Pudim cremoso com calda de caramelo',
      price: 18.90,
      image: 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400',
      tags: ['sem_gluten'],
      available: true,
      createdAt: new Date().toISOString()
    },
    {
      id: uuidv4(),
      restaurantId,
      categoryId: categories[4].id,
      name: 'Sorvete Vegano',
      description: 'Três bolas de sorvete à base de coco',
      price: 22.90,
      image: 'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=400',
      tags: ['vegano', 'sem_gluten'],
      available: true,
      createdAt: new Date().toISOString()
    },
  ];
  
  // Create tables
  const tables = Array.from({ length: 10 }, (_, i) => ({
    id: uuidv4(),
    restaurantId,
    number: i + 1,
    status: 'available',
    createdAt: new Date().toISOString()
  }));
  
  // Insert all data
  await db.collection('restaurants').insertOne(restaurant);
  await db.collection('users').insertOne(user);
  await db.collection('categories').insertMany(categories);
  await db.collection('products').insertMany(products);
  await db.collection('tables').insertMany(tables);
  
  console.log('Demo restaurant seeded successfully!');
  return restaurant;
}
