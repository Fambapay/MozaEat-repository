'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { 
  ArrowLeft, ChefHat, Clock, CheckCircle, Flame, Bell,
  Volume2, VolumeX, RefreshCw, Loader2, UtensilsCrossed,
  Timer, AlertCircle, Package, Home, QrCode, Sparkles
} from 'lucide-react';

const STATUS_CONFIG = {
  new: { 
    label: 'Novos', 
    color: 'bg-red-500', 
    lightBg: 'bg-red-50 border-red-200',
    icon: Bell,
    description: 'Aguardando preparação'
  },
  preparing: { 
    label: 'Em Preparação', 
    color: 'bg-amber-500', 
    lightBg: 'bg-amber-50 border-amber-200',
    icon: Flame,
    description: 'Sendo preparados'
  },
  ready: { 
    label: 'Prontos', 
    color: 'bg-emerald-500', 
    lightBg: 'bg-emerald-50 border-emerald-200',
    icon: CheckCircle,
    description: 'Prontos para servir'
  }
};

function TimeAgo({ date }) {
  const [timeAgo, setTimeAgo] = useState('');
  
  useEffect(() => {
    const update = () => {
      const now = new Date();
      const orderDate = new Date(date);
      const diffMs = now - orderDate;
      const diffMins = Math.floor(diffMs / 60000);
      
      if (diffMins < 1) setTimeAgo('Agora');
      else if (diffMins < 60) setTimeAgo(`${diffMins} min`);
      else setTimeAgo(`${Math.floor(diffMins / 60)}h ${diffMins % 60}m`);
    };
    
    update();
    const interval = setInterval(update, 30000);
    return () => clearInterval(interval);
  }, [date]);
  
  return <span>{timeAgo}</span>;
}

function OrderCard({ order, onStatusChange, updating }) {
  const config = STATUS_CONFIG[order.status];
  const orderDate = new Date(order.createdAt);
  const now = new Date();
  const waitingMins = Math.floor((now - orderDate) / 60000);
  const isUrgent = order.status === 'new' && waitingMins > 10;
  
  const getNextStatus = () => {
    if (order.status === 'new') return 'preparing';
    if (order.status === 'preparing') return 'ready';
    return null;
  };

  const getActionLabel = () => {
    if (order.status === 'new') return 'Iniciar Preparo';
    if (order.status === 'preparing') return 'Marcar Pronto';
    return null;
  };

  const nextStatus = getNextStatus();

  return (
    <Card className={`
      overflow-hidden transition-all duration-300 hover:shadow-lg
      ${isUrgent ? 'ring-2 ring-red-500 animate-pulse' : ''}
      ${order.status === 'new' ? 'bg-white border-red-200 shadow-red-100' : ''}
      ${order.status === 'preparing' ? 'bg-white border-amber-200 shadow-amber-100' : ''}
      ${order.status === 'ready' ? 'bg-white border-emerald-200 shadow-emerald-100' : ''}
    `}>
      {/* Header */}
      <div className={`px-4 py-3 ${config.color} text-white`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-lg font-bold">
              {order.tableNumber}
            </div>
            <div>
              <h3 className="font-bold text-lg">Mesa {order.tableNumber}</h3>
              <p className="text-xs text-white/80">{order.items.length} {order.items.length === 1 ? 'item' : 'itens'}</p>
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-1 text-white/90">
              <Timer className="w-4 h-4" />
              <TimeAgo date={order.createdAt} />
            </div>
            {isUrgent && (
              <Badge className="bg-white text-red-600 mt-1">
                <AlertCircle className="w-3 h-3 mr-1" />
                Urgente!
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Items */}
      <CardContent className="p-4">
        <div className="space-y-2 mb-4">
          {order.items.map((item, idx) => (
            <div key={idx} className="flex items-start gap-3 py-2 border-b border-gray-100 last:border-0">
              <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center font-bold text-gray-700">
                {item.quantity}x
              </div>
              <div className="flex-1">
                <p className="font-medium text-gray-900">{item.name}</p>
                {item.notes && (
                  <p className="text-sm text-amber-600 mt-0.5 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {item.notes}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Action Button */}
        {nextStatus && (
          <Button
            onClick={() => onStatusChange(order.id, nextStatus)}
            disabled={updating === order.id}
            className={`w-full h-12 text-base font-semibold transition-all ${
              order.status === 'new' 
                ? 'bg-amber-500 hover:bg-amber-600 text-white' 
                : 'bg-emerald-500 hover:bg-emerald-600 text-white'
            }`}
          >
            {updating === order.id ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                {order.status === 'new' ? <Flame className="w-5 h-5 mr-2" /> : <CheckCircle className="w-5 h-5 mr-2" />}
                {getActionLabel()}
              </>
            )}
          </Button>
        )}
        
        {order.status === 'ready' && (
          <div className="text-center py-2 text-emerald-600 font-medium flex items-center justify-center gap-2">
            <Sparkles className="w-5 h-5" />
            Aguardando entrega
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function CozinhaPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [restaurant, setRestaurant] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [connected, setConnected] = useState(false);
  const audioRef = useRef(null);

  const token = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null;

  useEffect(() => {
    if (!token) { router.push('/admin'); return; }
    const rest = localStorage.getItem('admin_restaurant');
    if (rest) setRestaurant(JSON.parse(rest));
    fetchOrders();
    setupSSE();
  }, [router, token]);

  const fetchOrders = async () => {
    try {
      const response = await fetch('/api/admin/orders', { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      if (response.ok) {
        const data = await response.json();
        setOrders(data.filter(o => o.status !== 'delivered'));
      }
    } catch { 
      toast.error('Erro ao carregar pedidos'); 
    } finally { 
      setLoading(false); 
    }
  };

  const setupSSE = () => {
    const rest = localStorage.getItem('admin_restaurant');
    const restaurantData = rest ? JSON.parse(rest) : null;
    if (!restaurantData) return;

    const eventSource = new EventSource(`/api/admin/orders/stream?restaurantId=${restaurantData.id}`);
    
    eventSource.onopen = () => setConnected(true);
    eventSource.onerror = () => setConnected(false);
    
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'new_order') {
          setOrders(prev => [data.order, ...prev]);
          if (soundEnabled) playSound();
          toast.success(`Novo pedido! Mesa ${data.order.tableNumber}`, {
            icon: '🔔'
          });
        } else if (data.type === 'order_updated') {
          setOrders(prev => prev.map(o => o.id === data.order.id ? data.order : o));
        }
      } catch (e) {}
    };

    return () => eventSource.close();
  };

  const playSound = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    }
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    setUpdating(orderId);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: newStatus })
      });
      if (response.ok) {
        const updated = await response.json();
        if (newStatus === 'delivered') {
          setOrders(prev => prev.filter(o => o.id !== orderId));
        } else {
          setOrders(prev => prev.map(o => o.id === orderId ? updated : o));
        }
        toast.success(
          newStatus === 'preparing' ? 'Preparação iniciada!' :
          newStatus === 'ready' ? 'Pedido pronto!' :
          'Status atualizado!'
        );
      }
    } catch { 
      toast.error('Erro ao atualizar'); 
    } finally { 
      setUpdating(null); 
    }
  };

  const markAsDelivered = async (orderId) => {
    await updateOrderStatus(orderId, 'delivered');
  };

  const ordersByStatus = {
    new: orders.filter(o => o.status === 'new'),
    preparing: orders.filter(o => o.status === 'preparing'),
    ready: orders.filter(o => o.status === 'ready')
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-emerald-500 mx-auto mb-4" />
          <p className="text-gray-600">A carregar pedidos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Audio for notifications */}
      <audio ref={audioRef} src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleRgAQJ/markup" preload="auto" />

      {/* Header */}
      <header className="bg-white border-b shadow-sm sticky top-0 z-50">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/admin/dashboard">
                <Button variant="ghost" size="icon" className="h-10 w-10">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl flex items-center justify-center">
                  <ChefHat className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="font-bold text-lg">KDS - Cozinha</h1>
                  <p className="text-xs text-gray-500">{restaurant?.name}</p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {/* Connection Status */}
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${
                connected ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
              }`}>
                <div className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
                {connected ? 'Online' : 'Offline'}
              </div>
              
              {/* Sound Toggle */}
              <Button
                variant="outline"
                size="icon"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={soundEnabled ? 'text-emerald-600 border-emerald-200' : 'text-gray-400'}
              >
                {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </Button>
              
              {/* Refresh */}
              <Button variant="outline" size="icon" onClick={fetchOrders}>
                <RefreshCw className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Stats Bar */}
      <div className="bg-white border-b px-4 py-3">
        <div className="flex items-center justify-center gap-6 text-sm">
          {Object.entries(STATUS_CONFIG).map(([status, config]) => {
            const count = ordersByStatus[status]?.length || 0;
            const Icon = config.icon;
            return (
              <div key={status} className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-lg ${config.color} flex items-center justify-center`}>
                  <Icon className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="font-bold text-lg leading-none">{count}</p>
                  <p className="text-xs text-gray-500">{config.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Content - 3 Columns */}
      <main className="p-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* New Orders Column */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <h2 className="font-bold text-gray-800">
                Novos ({ordersByStatus.new.length})
              </h2>
            </div>
            <div className="space-y-4">
              {ordersByStatus.new.length === 0 ? (
                <div className="bg-white rounded-xl border-2 border-dashed border-gray-200 p-8 text-center">
                  <Bell className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">Nenhum pedido novo</p>
                  <p className="text-gray-400 text-sm">Os pedidos aparecerão aqui</p>
                </div>
              ) : (
                ordersByStatus.new.map(order => (
                  <OrderCard 
                    key={order.id} 
                    order={order} 
                    onStatusChange={updateOrderStatus}
                    updating={updating}
                  />
                ))
              )}
            </div>
          </div>

          {/* Preparing Column */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-3 h-3 rounded-full bg-amber-500" />
              <h2 className="font-bold text-gray-800">
                Preparando ({ordersByStatus.preparing.length})
              </h2>
            </div>
            <div className="space-y-4">
              {ordersByStatus.preparing.length === 0 ? (
                <div className="bg-white rounded-xl border-2 border-dashed border-gray-200 p-8 text-center">
                  <Flame className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">Nenhum em preparação</p>
                  <p className="text-gray-400 text-sm">Clique "Iniciar Preparo" para mover</p>
                </div>
              ) : (
                ordersByStatus.preparing.map(order => (
                  <OrderCard 
                    key={order.id} 
                    order={order} 
                    onStatusChange={updateOrderStatus}
                    updating={updating}
                  />
                ))
              )}
            </div>
          </div>

          {/* Ready Column */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-3 h-3 rounded-full bg-emerald-500" />
              <h2 className="font-bold text-gray-800">
                Prontos ({ordersByStatus.ready.length})
              </h2>
            </div>
            <div className="space-y-4">
              {ordersByStatus.ready.length === 0 ? (
                <div className="bg-white rounded-xl border-2 border-dashed border-gray-200 p-8 text-center">
                  <CheckCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">Nenhum pronto</p>
                  <p className="text-gray-400 text-sm">Pedidos prontos aparecem aqui</p>
                </div>
              ) : (
                ordersByStatus.ready.map(order => (
                  <div key={order.id}>
                    <OrderCard 
                      order={order} 
                      onStatusChange={updateOrderStatus}
                      updating={updating}
                    />
                    <Button
                      variant="outline"
                      className="w-full mt-2 border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                      onClick={() => markAsDelivered(order.id)}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Marcar como Entregue
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Empty State */}
        {orders.length === 0 && (
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <UtensilsCrossed className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Sem pedidos no momento</h3>
            <p className="text-gray-500 mb-6">Quando os clientes fizerem pedidos, eles aparecerão aqui automaticamente.</p>
            <div className="flex items-center justify-center gap-2 text-sm text-gray-400">
              <div className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
              {connected ? 'Aguardando novos pedidos...' : 'Reconectando...'}
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg">
        <div className="grid grid-cols-4 gap-1 p-2">
          <Link href="/admin/dashboard">
            <Button variant="ghost" className="w-full flex-col h-auto py-2">
              <Home className="w-5 h-5" />
              <span className="text-[10px] mt-1">Início</span>
            </Button>
          </Link>
          <Link href="/admin/cozinha">
            <Button variant="ghost" className="w-full flex-col h-auto py-2 text-orange-600">
              <ChefHat className="w-5 h-5" />
              <span className="text-[10px] mt-1">Cozinha</span>
            </Button>
          </Link>
          <Link href="/admin/cardapio">
            <Button variant="ghost" className="w-full flex-col h-auto py-2">
              <Package className="w-5 h-5" />
              <span className="text-[10px] mt-1">Cardápio</span>
            </Button>
          </Link>
          <Link href="/admin/mesas">
            <Button variant="ghost" className="w-full flex-col h-auto py-2">
              <QrCode className="w-5 h-5" />
              <span className="text-[10px] mt-1">QR Codes</span>
            </Button>
          </Link>
        </div>
      </nav>
    </div>
  );
}
