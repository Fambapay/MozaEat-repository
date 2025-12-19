// Dados mockados para o MVP

export const restaurant = {
  id: 'rest-001',
  name: 'Restaurante Demo',
  logo: '🍽️',
  description: 'O melhor sabor da cidade'
};

export const tables = [
  { id: 'mesa-1', number: 1 },
  { id: 'mesa-2', number: 2 },
  { id: 'mesa-3', number: 3 },
  { id: 'mesa-4', number: 4 },
  { id: 'mesa-5', number: 5 },
  { id: 'mesa-6', number: 6 },
  { id: 'mesa-7', number: 7 },
  { id: 'mesa-8', number: 8 },
  { id: 'mesa-9', number: 9 },
  { id: 'mesa-10', number: 10 },
];

export const categories = [
  { id: 'cat-1', name: 'Entradas', order: 1, icon: '🥗' },
  { id: 'cat-2', name: 'Pratos Principais', order: 2, icon: '🍖' },
  { id: 'cat-3', name: 'Massas', order: 3, icon: '🍝' },
  { id: 'cat-4', name: 'Bebidas', order: 4, icon: '🥤' },
  { id: 'cat-5', name: 'Sobremesas', order: 5, icon: '🍰' },
];

export const products = [
  // Entradas
  {
    id: 'prod-1',
    categoryId: 'cat-1',
    name: 'Bruschetta Italiana',
    description: 'Pão italiano crocante com tomate, manjericão e azeite extra virgem',
    price: 24.90,
    image: 'https://images.unsplash.com/photo-1572695157366-5e585ab2b69f?w=400',
    available: true
  },
  {
    id: 'prod-2',
    categoryId: 'cat-1',
    name: 'Carpaccio de Carne',
    description: 'Finas fatias de filé mignon com rúcula, parmesão e molho especial',
    price: 42.90,
    image: 'https://images.unsplash.com/photo-1588168333986-5078d3ae3976?w=400',
    available: true
  },
  {
    id: 'prod-3',
    categoryId: 'cat-1',
    name: 'Bolinho de Bacalhau (6 un)',
    description: 'Bolinhos crocantes de bacalhau servidos com aioli',
    price: 32.90,
    image: 'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=400',
    available: true
  },
  // Pratos Principais
  {
    id: 'prod-4',
    categoryId: 'cat-2',
    name: 'Picanha na Brasa',
    description: 'Picanha grelhada (400g) com arroz, farofa e vinagrete',
    price: 89.90,
    image: 'https://images.unsplash.com/photo-1594041680534-e8c8cdebd659?w=400',
    available: true
  },
  {
    id: 'prod-5',
    categoryId: 'cat-2',
    name: 'Salmão Grelhado',
    description: 'Filé de salmão com legumes salteados e molho de maracujá',
    price: 72.90,
    image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=400',
    available: true
  },
  {
    id: 'prod-6',
    categoryId: 'cat-2',
    name: 'Frango à Parmegiana',
    description: 'Peito de frango empanado com molho de tomate, queijo gratinado',
    price: 49.90,
    image: 'https://images.unsplash.com/photo-1632778149955-e80f8ceca2e8?w=400',
    available: true
  },
  // Massas
  {
    id: 'prod-7',
    categoryId: 'cat-3',
    name: 'Lasanha Bolonhesa',
    description: 'Camadas de massa fresca com molho bolonhesa e bechamel',
    price: 54.90,
    image: 'https://images.unsplash.com/photo-1574894709920-11b28e7367e3?w=400',
    available: true
  },
  {
    id: 'prod-8',
    categoryId: 'cat-3',
    name: 'Spaghetti Carbonara',
    description: 'Massa al dente com bacon, ovos, parmesão e pimenta',
    price: 46.90,
    image: 'https://images.unsplash.com/photo-1612874742237-6526221588e3?w=400',
    available: true
  },
  {
    id: 'prod-9',
    categoryId: 'cat-3',
    name: 'Fettuccine Alfredo',
    description: 'Fettuccine com molho cremoso de parmesão e manteiga',
    price: 44.90,
    image: 'https://images.unsplash.com/photo-1645112411341-6c4fd023714a?w=400',
    available: true
  },
  // Bebidas
  {
    id: 'prod-10',
    categoryId: 'cat-4',
    name: 'Refrigerante Lata',
    description: 'Coca-Cola, Guaraná ou Sprite',
    price: 7.90,
    image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400',
    available: true
  },
  {
    id: 'prod-11',
    categoryId: 'cat-4',
    name: 'Sumo Natural 500ml',
    description: 'Laranja, Limão, Maracujá ou Abacaxi',
    price: 12.90,
    image: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400',
    available: true
  },
  {
    id: 'prod-12',
    categoryId: 'cat-4',
    name: 'Água Mineral 500ml',
    description: 'Com ou sem gás',
    price: 5.90,
    image: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=400',
    available: true
  },
  {
    id: 'prod-13',
    categoryId: 'cat-4',
    name: 'Cerveja Artesanal 600ml',
    description: 'IPA, Pilsen ou Weiss',
    price: 24.90,
    image: 'https://images.unsplash.com/photo-1608270586620-248524c67de9?w=400',
    available: true
  },
  // Sobremesas
  {
    id: 'prod-14',
    categoryId: 'cat-5',
    name: 'Petit Gâteau',
    description: 'Bolo de chocolate com centro cremoso, sorvete de creme',
    price: 28.90,
    image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400',
    available: true
  },
  {
    id: 'prod-15',
    categoryId: 'cat-5',
    name: 'Pudim de Leite',
    description: 'Pudim cremoso com calda de caramelo',
    price: 18.90,
    image: 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400',
    available: true
  },
  {
    id: 'prod-16',
    categoryId: 'cat-5',
    name: 'Tiramisu',
    description: 'Clássico italiano com mascarpone e café',
    price: 26.90,
    image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=400',
    available: true
  },
];

export function getTableById(tableId) {
  return tables.find(t => t.id === tableId);
}

export function getProductById(productId) {
  return products.find(p => p.id === productId);
}

export function getProductsByCategory(categoryId) {
  return products.filter(p => p.categoryId === categoryId && p.available);
}
