'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { 
  ShoppingCart, Plus, Minus, Trash2, Send, 
  ChevronLeft, Clock, CheckCircle2, Loader2,
  Leaf, Wheat, Star, Filter, X, Receipt,
  Bell, CreditCard, Banknote, Smartphone, UtensilsCrossed,
  Wifi, Instagram, Facebook, MapPin, ChevronRight, Utensils
} from 'lucide-react';

const TAG_CONFIG = {
  vegano: { label: 'Vegano', icon: Leaf, color: 'bg-green-100 text-green-700' },
  vegetariano: { label: 'Vegetariano', icon: Leaf, color: 'bg-lime-100 text-lime-700' },
  sem_gluten: { label: 'Sem Glúten', icon: Wheat, color: 'bg-amber-100 text-amber-700' },
  destaque: { label: 'Destaque', icon: Star, color: 'bg-purple-100 text-purple-700' },
  picante: { label: 'Picante', icon: Star, color: 'bg-red-100 text-red-700' },
  novo: { label: 'Novo', icon: Star, color: 'bg-blue-100 text-blue-700' }
};

const STATUS_LABELS = {
  new: { label: 'Na fila', color: 'bg-emerald-100 text-emerald-700' },
  preparing: { label: 'Preparando', color: 'bg-yellow-100 text-yellow-700' },
  ready: { label: 'Pronto', color: 'bg-green-100 text-green-700' },
  delivered: { label: 'Entregue', color: 'bg-gray-100 text-gray-500' }
};

// ============ WELCOME PAGE COMPONENT ============
function WelcomePage({ restaurant, tableNumber, onEnter }) {
  const primaryColor = restaurant?.colorTheme?.primary || '#10b981';
  
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Hero Banner */}
      <div className="relative h-[45vh] overflow-hidden">
        {/* Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: restaurant?.bannerImage 
              ? `url(${restaurant.bannerImage})` 
              : `linear-gradient(135deg, ${primaryColor}dd 0%, ${primaryColor}99 100%)`
          }}
        />
        
        {/* Overlay Gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/60" />
        
        {/* Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-6">
          {/* Logo */}
          <div className="w-24 h-24 rounded-full bg-white/95 shadow-2xl flex items-center justify-center mb-4 backdrop-blur">
            <span className="text-5xl">{restaurant?.logo || '🍽️'}</span>
          </div>
          
          {/* Restaurant Name */}
          <h1 className="text-3xl font-bold text-center text-white drop-shadow-lg">
            {restaurant?.name || 'Restaurante'}
          </h1>
          
          {/* Tagline */}
          {restaurant?.description && (
            <p className="text-white/90 text-center mt-2 max-w-xs drop-shadow">
              {restaurant.description}
            </p>
          )}
        </div>
      </div>

      {/* Info Card */}
      <div className="flex-1 -mt-8 relative z-10">
        <div className="bg-white rounded-t-3xl min-h-full shadow-xl">
          <div className="p-6 pt-8">
            {/* Welcome Message */}
            <div className="text-center mb-6">
              <h2 className="text-xl font-semibold text-gray-800">Bem-vindo! 👋</h2>
              <p className="text-gray-500 mt-1">Estamos felizes em recebê-lo</p>
            </div>

            {/* Info Cards */}
            <div className="space-y-3 mb-8">
              {/* Wi-Fi Card */}
              {restaurant?.settings?.wifiPassword && (
                <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-100">
                  <div className="w-12 h-12 rounded-xl bg-blue-500 flex items-center justify-center">
                    <Wifi className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-500">Wi-Fi Grátis</p>
                    <p className="font-mono font-bold text-lg text-gray-800">{restaurant.settings.wifiPassword}</p>
                  </div>
                </div>
              )}

              {/* Hours Card */}
              {restaurant?.settings?.hours && (
                <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-2xl border border-emerald-100">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500 flex items-center justify-center">
                    <Clock className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-500">Horário de Funcionamento</p>
                    <p className="font-semibold text-gray-800">{restaurant.settings.hours}</p>
                  </div>
                </div>
              )}

              {/* Social Media */}
              {(restaurant?.settings?.instagram || restaurant?.settings?.facebook) && (
                <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-pink-50 to-purple-50 rounded-2xl border border-pink-100">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center">
                    <Instagram className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-500">Siga-nos</p>
                    <p className="font-semibold text-gray-800">
                      {restaurant.settings.instagram || restaurant.settings.facebook}
                    </p>
                  </div>
                </div>
              )}

              {/* Location */}
              {restaurant?.settings?.address && (
                <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-orange-50 to-amber-50 rounded-2xl border border-orange-100">
                  <div className="w-12 h-12 rounded-xl bg-orange-500 flex items-center justify-center">
                    <MapPin className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-500">Localização</p>
                    <p className="font-semibold text-gray-800">{restaurant.settings.address}</p>
                  </div>
                </div>
              )}
            </div>

            {/* CTA Button */}
            <Button
              onClick={onEnter}
              className="w-full h-16 text-xl font-bold rounded-2xl shadow-lg transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
              style={{ 
                backgroundColor: primaryColor,
                boxShadow: `0 10px 40px ${primaryColor}40`
              }}
            >
              <Utensils className="w-6 h-6 mr-3" />
              Ver Cardápio
              <ChevronRight className="w-6 h-6 ml-2" />
            </Button>

            {/* Table Indicator */}
            <div className="mt-6 text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-full">
                <div 
                  className="w-3 h-3 rounded-full animate-pulse"
                  style={{ backgroundColor: primaryColor }}
                />
                <span className="text-sm text-gray-600">
                  Você está na <strong>Mesa {tableNumber}</strong>
                </span>
              </div>
            </div>

            {/* Powered By */}
            <p className="text-center text-xs text-gray-400 mt-6">
              Powered by <strong className="text-emerald-600">MozaEat</strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============ MAIN MENU PAGE ============
export default function MenuPage() {
  const params = useParams();
  const router = useRouter();
  const { restaurantSlug, tableNumber } = params;

  const [showWelcome, setShowWelcome] = useState(true);
  const [restaurant, setRestaurant] = useState(null);
  const [menu, setMenu] = useState([]);
  const [cart, setCart] = useState([]);
  const [activeCategory, setActiveCategory] = useState(null);
  const [activeFilter, setActiveFilter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [showComanda, setShowComanda] = useState(false);
  const [showCallModal, setShowCallModal] = useState(false);
  const [comanda, setComanda] = useState({ orders: [], total: 0 });
  const [callingWaiter, setCallingWaiter] = useState(false);

  // Check if user has already seen welcome page in this session
  useEffect(() => {
    const sessionKey = `welcome_${restaurantSlug}_${tableNumber}`;
    const hasSeenWelcome = sessionStorage.getItem(sessionKey);
    if (hasSeenWelcome) {
      setShowWelcome(false);
    }
  }, [restaurantSlug, tableNumber]);

  useEffect(() => {
    fetchData();
  }, [restaurantSlug, tableNumber]);

  const fetchData = async (retryCount = 0) => {
    try {
      const tableRes = await fetch(`/api/r/${restaurantSlug}/mesa/${tableNumber}`);
      if (!tableRes.ok) {
        toast.error('Mesa não encontrada');
        router.push('/');
        return;
      }
      const tableData = await tableRes.json();
      setRestaurant(tableData.restaurant);

      const menuRes = await fetch(`/api/r/${restaurantSlug}/menu`);
      if (menuRes.ok) {
        const menuResponse = await menuRes.json();
        // Handle nested menu structure from API
        const menuArray = menuResponse.menu || menuResponse;
        
        // Flatten products from categories if menu is grouped
        let products = [];
        if (Array.isArray(menuArray) && menuArray[0]?.products) {
          // Menu is grouped by category
          menuArray.forEach(cat => {
            if (cat.products) {
              products.push(...cat.products.map(p => ({
                ...p,
                categoryId: cat.id,
                categoryName: cat.name,
                categoryIcon: cat.icon
              })));
            }
          });
        } else if (Array.isArray(menuArray)) {
          products = menuArray;
        }
        
        setMenu(products.filter(item => item.available !== false));
        if (products.length > 0) {
          const categories = [...new Set(products.map(i => i.categoryId))];
          if (categories.length > 0) setActiveCategory(categories[0]);
        }
      }

      const comandaRes = await fetch(`/api/r/${restaurantSlug}/mesa/${tableNumber}/orders`);
      if (comandaRes.ok) {
        const comandaData = await comandaRes.json();
        setComanda(comandaData);
      }
    } catch (error) {
      // Retry up to 2 times before showing error
      if (retryCount < 2) {
        setTimeout(() => fetchData(retryCount + 1), 1000);
        return;
      }
      // Only show error if not on welcome page
      if (!showWelcome) {
        toast.error('Erro ao carregar dados');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEnterMenu = () => {
    const sessionKey = `welcome_${restaurantSlug}_${tableNumber}`;
    sessionStorage.setItem(sessionKey, 'true');
    setShowWelcome(false);
  };

  const categories = useMemo(() => {
    const cats = {};
    menu.forEach(item => {
      if (!cats[item.categoryId]) {
        cats[item.categoryId] = { id: item.categoryId, name: item.categoryName, icon: item.categoryIcon };
      }
    });
    return Object.values(cats);
  }, [menu]);

  const filteredMenu = useMemo(() => {
    let filtered = menu;
    if (activeCategory) filtered = filtered.filter(i => i.categoryId === activeCategory);
    if (activeFilter) filtered = filtered.filter(i => i.tags?.includes(activeFilter));
    return filtered;
  }, [menu, activeCategory, activeFilter]);

  const addToCart = useCallback((product) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === product.id);
      if (existing) {
        return prev.map(i => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    toast.success(`${product.name} adicionado!`, { duration: 1500 });
  }, []);

  const updateQuantity = useCallback((productId, delta) => {
    setCart(prev => {
      return prev.map(i => {
        if (i.id === productId) {
          const newQty = i.quantity + delta;
          return newQty <= 0 ? null : { ...i, quantity: newQty };
        }
        return i;
      }).filter(Boolean);
    });
  }, []);

  const cartTotal = useMemo(() => cart.reduce((sum, i) => sum + i.price * i.quantity, 0), [cart]);
  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);

  const submitOrder = async () => {
    if (cart.length === 0) return;
    setSending(true);
    try {
      const response = await fetch(`/api/r/${restaurantSlug}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber: parseInt(tableNumber),
          items: cart.map(i => ({ productId: i.id, quantity: i.quantity, notes: i.notes }))
        })
      });
      if (response.ok) {
        toast.success('Pedido enviado para a cozinha!');
        setCart([]);
        setShowCart(false);
        fetchData();
      } else {
        const error = await response.json();
        toast.error(error.error || 'Erro ao enviar pedido');
      }
    } catch (e) {
      toast.error('Erro de conexão');
    } finally {
      setSending(false);
    }
  };

  const callWaiter = async (type, paymentMethod = null) => {
    setCallingWaiter(true);
    try {
      const response = await fetch(`/api/r/${restaurantSlug}/mesa/${tableNumber}/call`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, paymentMethod })
      });
      if (response.ok) {
        toast.success(type === 'bill' ? 'A solicitar a conta...' : 'A chamar o empregado...');
        setShowCallModal(false);
      }
    } catch (e) {
      toast.error('Erro ao chamar');
    } finally {
      setCallingWaiter(false);
    }
  };

  const primaryColor = restaurant?.colorTheme?.primary || '#10b981';

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: primaryColor }} />
      </div>
    );
  }

  // Show Welcome Page first
  if (showWelcome) {
    return (
      <WelcomePage 
        restaurant={restaurant} 
        tableNumber={tableNumber}
        onEnter={handleEnterMenu}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <header 
        className="sticky top-0 z-40 text-white shadow-lg"
        style={{ backgroundColor: primaryColor }}
      >
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setShowWelcome(true)}
                className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="font-bold">{restaurant?.name}</h1>
                <p className="text-xs text-white/80">Mesa {tableNumber}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="ghost" 
                size="icon"
                className="text-white hover:bg-white/20"
                onClick={() => setShowComanda(true)}
              >
                <Receipt className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="px-2 pb-2">
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                  activeCategory === cat.id 
                    ? 'bg-white text-gray-800' 
                    : 'bg-white/20 text-white'
                }`}
              >
                {cat.icon} {cat.name}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Menu */}
      <main className="p-4">
        <div className="grid grid-cols-1 gap-4">
          {filteredMenu.map(product => (
            <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow">
              <div className="flex">
                <div className="w-28 h-28 flex-shrink-0 bg-gray-100">
                  {product.image ? (
                    <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-3xl">🍽️</div>
                  )}
                </div>
                <CardContent className="flex-1 p-3">
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm">{product.name}</h3>
                      {product.description && (
                        <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{product.description}</p>
                      )}
                      <div className="flex items-center gap-1 mt-2 flex-wrap">
                        {product.tags?.map(tag => {
                          const config = TAG_CONFIG[tag];
                          return config ? (
                            <Badge key={tag} className={`${config.color} text-[10px] px-1.5`}>
                              {config.label}
                            </Badge>
                          ) : null;
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="font-bold" style={{ color: primaryColor }}>
                      {product.price.toLocaleString()} MZN
                    </span>
                    <Button
                      size="sm"
                      onClick={() => addToCart(product)}
                      style={{ backgroundColor: primaryColor }}
                      className="rounded-full h-8 px-3"
                    >
                      <Plus className="w-4 h-4 mr-1" /> Adicionar
                    </Button>
                  </div>
                </CardContent>
              </div>
            </Card>
          ))}
        </div>
      </main>

      {/* Bottom Actions */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-xl p-3 safe-area-inset-bottom">
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => setShowCallModal(true)}
          >
            <Bell className="w-4 h-4 mr-2" />
            Chamar
          </Button>
          <Button
            className="flex-1 relative"
            onClick={() => setShowCart(true)}
            disabled={cart.length === 0}
            style={{ backgroundColor: cart.length > 0 ? primaryColor : undefined }}
          >
            <ShoppingCart className="w-4 h-4 mr-2" />
            Ver Pedido
            {cartCount > 0 && (
              <span className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Cart Modal */}
      {showCart && (
        <div className="fixed inset-0 bg-black/50 z-50" onClick={() => setShowCart(false)}>
          <div 
            className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl max-h-[80vh] overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-4 border-b flex items-center justify-between">
              <h2 className="text-lg font-bold">O Seu Pedido</h2>
              <button onClick={() => setShowCart(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto max-h-[50vh]">
              {cart.map(item => (
                <div key={item.id} className="flex items-center gap-3 py-3 border-b last:border-0">
                  <div className="w-14 h-14 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">🍽️</div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-sm truncate">{item.name}</h3>
                    <p className="text-sm" style={{ color: primaryColor }}>{item.price.toLocaleString()} MZN</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => updateQuantity(item.id, -1)}
                      className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-6 text-center font-medium">{item.quantity}</span>
                    <button 
                      onClick={() => updateQuantity(item.id, 1)}
                      className="w-8 h-8 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: primaryColor, color: 'white' }}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 border-t bg-gray-50">
              <div className="flex justify-between items-center mb-4">
                <span className="text-gray-600">Total</span>
                <span className="text-2xl font-bold" style={{ color: primaryColor }}>
                  {cartTotal.toLocaleString()} MZN
                </span>
              </div>
              <Button
                className="w-full h-14 text-lg font-semibold rounded-xl"
                onClick={submitOrder}
                disabled={sending}
                style={{ backgroundColor: primaryColor }}
              >
                {sending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <Send className="w-5 h-5 mr-2" />
                    Enviar Pedido
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Comanda Modal */}
      {showComanda && (
        <div className="fixed inset-0 bg-black/50 z-50" onClick={() => setShowComanda(false)}>
          <div 
            className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl max-h-[80vh] overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-4 border-b flex items-center justify-between">
              <h2 className="text-lg font-bold">Comanda - Mesa {tableNumber}</h2>
              <button onClick={() => setShowComanda(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto max-h-[50vh]">
              {comanda.orders.length === 0 ? (
                <p className="text-center text-gray-500 py-8">Nenhum pedido ainda</p>
              ) : (
                comanda.orders.map((order, idx) => (
                  <div key={idx} className="mb-4 p-3 bg-gray-50 rounded-xl">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs text-gray-500">
                        {new Date(order.createdAt).toLocaleTimeString('pt-MZ', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <Badge className={STATUS_LABELS[order.status]?.color}>
                        {STATUS_LABELS[order.status]?.label}
                      </Badge>
                    </div>
                    {order.items.map((item, i) => (
                      <div key={i} className="flex justify-between text-sm py-1">
                        <span>{item.quantity}x {item.name}</span>
                        <span>{(item.price * item.quantity).toLocaleString()} MZN</span>
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
            <div className="p-4 border-t bg-gray-50">
              <div className="flex justify-between items-center">
                <span className="text-lg font-medium">Total da Conta</span>
                <span className="text-2xl font-bold" style={{ color: primaryColor }}>
                  {comanda.total.toLocaleString()} MZN
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Call Waiter Modal */}
      {showCallModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setShowCallModal(false)}>
          <div 
            className="w-full bg-white rounded-t-3xl p-6"
            onClick={e => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-center mb-4">Como podemos ajudar?</h2>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <Button
                variant="outline"
                className="h-20 flex-col"
                onClick={() => callWaiter('assistance')}
                disabled={callingWaiter}
              >
                <Bell className="w-6 h-6 mb-1" style={{ color: primaryColor }} />
                <span className="text-xs">Chamar Empregado</span>
              </Button>
              <Button
                variant="outline"
                className="h-20 flex-col"
                onClick={() => callWaiter('bill', 'card')}
                disabled={callingWaiter}
              >
                <CreditCard className="w-6 h-6 mb-1 text-blue-600" />
                <span className="text-xs">Pagar Cartão</span>
              </Button>
              <Button
                variant="outline"
                className="h-20 flex-col"
                onClick={() => callWaiter('bill', 'cash')}
                disabled={callingWaiter}
              >
                <Banknote className="w-6 h-6 mb-1 text-green-600" />
                <span className="text-xs">Pagar Dinheiro</span>
              </Button>
              <Button
                variant="outline"
                className="h-20 flex-col"
                onClick={() => callWaiter('bill', 'mpesa')}
                disabled={callingWaiter}
              >
                <Smartphone className="w-6 h-6 mb-1 text-red-600" />
                <span className="text-xs">Pagar M-Pesa</span>
              </Button>
            </div>
            <Button variant="ghost" className="w-full" onClick={() => setShowCallModal(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      )}

      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .safe-area-inset-bottom { padding-bottom: max(12px, env(safe-area-inset-bottom)); }
      `}</style>
    </div>
  );
}
