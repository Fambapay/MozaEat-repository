'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { 
  Loader2, LogOut, Shield, Store, DollarSign, ShoppingCart,
  TrendingUp, Users, Calendar, ExternalLink, Search, Eye,
  CheckCircle, XCircle, Clock, BarChart3, RefreshCw, 
  ChefHat, Utensils, CreditCard, Settings, ArrowUpRight
} from 'lucide-react';
import { Input } from '@/components/ui/input';

const STATUS_CONFIG = {
  active: { label: 'Activo', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30', icon: CheckCircle },
  trialing: { label: 'Trial', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30', icon: Clock },
  canceled: { label: 'Cancelado', color: 'bg-red-500/20 text-red-400 border-red-500/30', icon: XCircle },
  past_due: { label: 'Pendente', color: 'bg-amber-500/20 text-amber-400 border-amber-500/30', icon: Clock },
  none: { label: 'Sem Plano', color: 'bg-slate-500/20 text-slate-400 border-slate-500/30', icon: XCircle }
};

export default function OwnerDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    const token = localStorage.getItem('owner_token');
    if (!token) {
      router.push('/owner');
      return;
    }
    fetchData(token);
  }, [router]);

  const fetchData = async (token) => {
    try {
      const [statsRes, restaurantsRes] = await Promise.all([
        fetch('/api/owner/stats', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/owner/restaurants', { headers: { Authorization: `Bearer ${token}` } })
      ]);

      if (!statsRes.ok || !restaurantsRes.ok) {
        throw new Error('Sessão expirada');
      }

      const [statsData, restaurantsData] = await Promise.all([
        statsRes.json(),
        restaurantsRes.json()
      ]);

      setStats(statsData);
      setRestaurants(restaurantsData);
    } catch (error) {
      localStorage.removeItem('owner_token');
      router.push('/owner');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('owner_token');
    router.push('/owner');
  };

  const handleAccessRestaurant = async (restaurant) => {
    const token = localStorage.getItem('owner_token');
    try {
      const response = await fetch('/api/owner/impersonate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ restaurantId: restaurant.id })
      });

      if (!response.ok) throw new Error('Erro ao aceder');

      const data = await response.json();
      
      // Store credentials and redirect directly
      localStorage.setItem('admin_token', data.token);
      localStorage.setItem('admin_restaurant', JSON.stringify(data.restaurant));
      localStorage.setItem('admin_user', JSON.stringify(data.user));
      localStorage.setItem('owner_access', 'true');
      
      // Open in new tab
      window.open('/admin/dashboard', '_blank');
      toast.success(`A aceder ${restaurant.name}`);
    } catch (error) {
      toast.error('Erro ao aceder ao restaurante');
    }
  };

  const filteredRestaurants = restaurants.filter(r => {
    const matchesSearch = r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         r.slug.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (r.ownerEmail && r.ownerEmail.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = filterStatus === 'all' || (r.subscriptionStatus || 'none') === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const monthlyRevenue = (stats?.activeSubscriptions || 0) * 5000;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-amber-500 mx-auto mb-4" />
          <p className="text-slate-400">A carregar dados...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-xl border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/20">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-xl text-white">MozaEat</h1>
                <p className="text-xs text-amber-500 font-medium">Painel do Proprietário</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => fetchData(localStorage.getItem('owner_token'))}
                className="text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <RefreshCw className="w-5 h-5" />
              </Button>
              <Button 
                variant="ghost" 
                onClick={handleLogout} 
                className="text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <LogOut className="w-5 h-5 mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20 rounded-2xl p-6">
          <h2 className="text-2xl font-bold text-white mb-2">Bem-vindo de volta! 👋</h2>
          <p className="text-slate-400">Aqui está o resumo da sua plataforma MozaEat.</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 border-slate-700/50 backdrop-blur overflow-hidden relative group hover:border-amber-500/30 transition-all">
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <CardContent className="p-5 relative">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">Restaurantes</p>
                  <p className="text-3xl font-bold text-white mt-1">{stats?.totalRestaurants || 0}</p>
                  <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    +{stats?.newThisMonth || 0} este mês
                  </p>
                </div>
                <div className="w-12 h-12 bg-amber-500/20 rounded-xl flex items-center justify-center">
                  <Store className="w-6 h-6 text-amber-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 border-slate-700/50 backdrop-blur overflow-hidden relative group hover:border-emerald-500/30 transition-all">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <CardContent className="p-5 relative">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">Assinaturas</p>
                  <p className="text-3xl font-bold text-white mt-1">{stats?.activeSubscriptions || 0}</p>
                  <p className="text-xs text-slate-500 mt-2">
                    {stats?.pendingSubscriptions || 0} pendentes
                  </p>
                </div>
                <div className="w-12 h-12 bg-emerald-500/20 rounded-xl flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-emerald-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 border-slate-700/50 backdrop-blur overflow-hidden relative group hover:border-green-500/30 transition-all">
            <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <CardContent className="p-5 relative">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">Receita Mensal</p>
                  <p className="text-2xl font-bold text-white mt-1">{monthlyRevenue.toLocaleString()}</p>
                  <p className="text-xs text-slate-500 mt-2">MZN</p>
                </div>
                <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-green-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 border-slate-700/50 backdrop-blur overflow-hidden relative group hover:border-blue-500/30 transition-all">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <CardContent className="p-5 relative">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">Pedidos</p>
                  <p className="text-3xl font-bold text-white mt-1">{stats?.totalOrders || 0}</p>
                  <p className="text-xs text-slate-500 mt-2">
                    {stats?.ordersThisMonth || 0} este mês
                  </p>
                </div>
                <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                  <ShoppingCart className="w-6 h-6 text-blue-500" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
              filterStatus === 'all' 
                ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/25' 
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            Todos ({restaurants.length})
          </button>
          {Object.entries(STATUS_CONFIG).map(([key, config]) => {
            const count = restaurants.filter(r => (r.subscriptionStatus || 'none') === key).length;
            if (count === 0) return null;
            return (
              <button
                key={key}
                onClick={() => setFilterStatus(filterStatus === key ? 'all' : key)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${
                  filterStatus === key 
                    ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/25' 
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                <config.icon className="w-3.5 h-3.5" />
                {config.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Restaurants List */}
        <Card className="bg-slate-900/50 border-slate-800 backdrop-blur">
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="text-xl text-white flex items-center gap-2">
                  <Utensils className="w-5 h-5 text-amber-500" />
                  Restaurantes
                </CardTitle>
                <CardDescription className="text-slate-500 mt-1">
                  {filteredRestaurants.length} de {restaurants.length} restaurantes
                </CardDescription>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <Input
                  placeholder="Pesquisar restaurante..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus:border-amber-500/50 focus:ring-amber-500/20"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {filteredRestaurants.length === 0 ? (
                <div className="text-center py-12">
                  <Store className="w-16 h-16 mx-auto mb-4 text-slate-700" />
                  <p className="text-slate-500 text-lg">Nenhum restaurante encontrado</p>
                  <p className="text-slate-600 text-sm mt-1">Tente ajustar os filtros de pesquisa</p>
                </div>
              ) : (
                filteredRestaurants.map((restaurant) => {
                  const status = STATUS_CONFIG[restaurant.subscriptionStatus || 'none'];
                  return (
                    <div 
                      key={restaurant.id} 
                      className="bg-slate-800/50 hover:bg-slate-800 border border-slate-700/50 hover:border-slate-600 rounded-xl p-4 transition-all group"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 bg-gradient-to-br from-slate-700 to-slate-800 rounded-xl flex items-center justify-center text-2xl shadow-inner">
                            {restaurant.logo || '🍽️'}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-semibold text-white text-lg">{restaurant.name}</h3>
                              <Badge className={`${status.color} border text-xs`}>
                                {status.label}
                              </Badge>
                            </div>
                            <p className="text-sm text-slate-500 mt-0.5">/{restaurant.slug}</p>
                            {restaurant.ownerEmail && (
                              <p className="text-xs text-slate-600 mt-1">{restaurant.ownerEmail}</p>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2 sm:gap-3">
                          <div className="text-right mr-2 hidden md:block">
                            <p className="text-xs text-slate-600">Criado em</p>
                            <p className="text-sm text-slate-400">
                              {new Date(restaurant.createdAt).toLocaleDateString('pt-MZ')}
                            </p>
                          </div>
                          
                          <Button
                            onClick={() => handleAccessRestaurant(restaurant)}
                            className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white shadow-lg shadow-amber-500/20"
                          >
                            <Settings className="w-4 h-4 mr-2" />
                            Gerir
                          </Button>
                          
                          <Link href={`/${restaurant.slug}/mesa/1`} target="_blank">
                            <Button
                              variant="outline"
                              className="border-slate-600 text-slate-300 hover:bg-slate-700 hover:text-white"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
