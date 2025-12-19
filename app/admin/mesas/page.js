'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import QRCodeGenerator, { printAllQRCodes } from '@/components/QRCodeGenerator';
import { 
  ArrowLeft, Plus, Trash2, Loader2, QrCode, Download,
  ExternalLink, Printer, Grid3X3, Home, ChefHat, Package, X,
  Copy, Check
} from 'lucide-react';

export default function MesasPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [tables, setTables] = useState([]);
  const [restaurant, setRestaurant] = useState(null);
  const [newTableNumber, setNewTableNumber] = useState('');
  const [adding, setAdding] = useState(false);
  const [showQRModal, setShowQRModal] = useState(null);
  const [bulkAdd, setBulkAdd] = useState({ from: '', to: '' });
  const [showBulkModal, setShowBulkModal] = useState(false);

  const token = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null;
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';

  useEffect(() => {
    if (!token) { router.push('/admin'); return; }
    const rest = localStorage.getItem('admin_restaurant');
    if (rest) setRestaurant(JSON.parse(rest));
    fetchTables();
  }, [router, token]);

  const fetchTables = async () => {
    try {
      const response = await fetch('/api/admin/tables', { headers: { Authorization: `Bearer ${token}` } });
      if (response.ok) {
        const data = await response.json();
        setTables(data.sort((a, b) => a.number - b.number));
      }
    } catch { toast.error('Erro ao carregar'); }
    finally { setLoading(false); }
  };

  const addTable = async (number = null) => {
    const tableNumber = number || parseInt(newTableNumber);
    if (!tableNumber || tableNumber < 1) { 
      if (!number) toast.error('Número inválido'); 
      return false;
    }
    
    // Check if table already exists
    if (tables.some(t => t.number === tableNumber)) {
      if (!number) toast.error(`Mesa ${tableNumber} já existe`);
      return false;
    }
    
    if (!number) setAdding(true);
    try {
      const response = await fetch('/api/admin/tables', {
        method: 'POST', 
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ number: tableNumber })
      });
      if (!response.ok) throw new Error((await response.json()).error);
      if (!number) {
        toast.success(`Mesa ${tableNumber} criada!`);
        setNewTableNumber('');
      }
      return true;
    } catch (e) { 
      if (!number) toast.error(e.message || 'Erro'); 
      return false;
    } finally { 
      if (!number) setAdding(false); 
    }
  };

  const addBulkTables = async () => {
    const from = parseInt(bulkAdd.from);
    const to = parseInt(bulkAdd.to);
    
    if (!from || !to || from < 1 || to < from) {
      toast.error('Intervalo inválido');
      return;
    }
    
    if (to - from > 50) {
      toast.error('Máximo 50 mesas por vez');
      return;
    }
    
    setAdding(true);
    let created = 0;
    
    for (let i = from; i <= to; i++) {
      const success = await addTable(i);
      if (success) created++;
    }
    
    toast.success(`${created} mesas criadas!`);
    setShowBulkModal(false);
    setBulkAdd({ from: '', to: '' });
    fetchTables();
    setAdding(false);
  };

  const deleteTable = async (table) => {
    if (!confirm(`Excluir mesa ${table.number}?`)) return;
    try {
      await fetch(`/api/admin/tables/${table.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      toast.success('Mesa excluída');
      fetchTables();
    } catch { toast.error('Erro'); }
  };

  const getTableUrl = (n) => `${baseUrl}/${restaurant?.slug}/mesa/${n}`;
  const getQRCodeUrl = (n) => `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(getTableUrl(n))}`;

  const downloadQR = async (n) => {
    const response = await fetch(getQRCodeUrl(n));
    const blob = await response.blob();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${restaurant?.slug}-mesa-${n}-qrcode.png`;
    link.click();
    toast.success('QR Code descarregado!');
  };

  const printAll = () => {
    if (!restaurant) return;
    printAllQRCodes(restaurant.name, restaurant.slug, tables);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20 md:pb-6">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-40 shadow-sm">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/admin/dashboard">
                <Button variant="ghost" size="icon" className="h-9 w-9">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-lg font-bold">Mesas & QR Codes</h1>
                <p className="text-xs text-gray-500">{tables.length} mesas configuradas</p>
              </div>
            </div>
            <Button size="sm" onClick={printAll} className="bg-purple-600 hover:bg-purple-700">
              <Printer className="w-4 h-4 mr-2" /> Imprimir Todos
            </Button>
          </div>
        </div>
      </header>

      <main className="p-4 max-w-6xl mx-auto">
        {/* Add Table Section */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <h3 className="font-semibold mb-3">Adicionar Mesas</h3>
            
            {/* Single Add */}
            <div className="flex gap-2 mb-3">
              <Input 
                type="number" 
                min="1" 
                placeholder="Nº da mesa" 
                value={newTableNumber} 
                onChange={e => setNewTableNumber(e.target.value)} 
                onKeyDown={e => e.key === 'Enter' && addTable()}
                className="flex-1" 
              />
              <Button onClick={() => addTable()} disabled={adding} className="bg-emerald-500 hover:bg-emerald-600">
                {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4 mr-1" />Adicionar</>}
              </Button>
            </div>
            
            {/* Bulk Add Button */}
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setShowBulkModal(true)}
              className="w-full"
            >
              <Grid3X3 className="w-4 h-4 mr-2" />
              Criar várias mesas de uma vez
            </Button>
          </CardContent>
        </Card>

        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <h4 className="font-medium text-blue-800 mb-2">📱 Como funciona</h4>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• Cada mesa tem um QR Code único e permanente</li>
            <li>• O cliente escaneia e acede directamente ao cardápio</li>
            <li>• URL: <code className="bg-blue-100 px-1 rounded">{baseUrl}/{restaurant?.slug}/mesa/[número]</code></li>
            <li>• O QR Code identifica automaticamente o restaurante e a mesa</li>
          </ul>
        </div>

        {/* Tables Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {tables.map(table => (
            <Card key={table.id} className="hover:shadow-lg transition-shadow overflow-hidden">
              <CardContent className="p-3 text-center">
                <div 
                  className="cursor-pointer bg-white rounded-lg p-2 mb-2" 
                  onClick={() => setShowQRModal(table)}
                >
                  <img 
                    src={getQRCodeUrl(table.number)} 
                    alt={`QR Mesa ${table.number}`} 
                    className="w-full aspect-square rounded-lg" 
                  />
                </div>
                <h3 className="font-bold text-lg mb-2">Mesa {table.number}</h3>
                <div className="flex gap-1 justify-center">
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="h-8 w-8" 
                    onClick={() => downloadQR(table.number)}
                    title="Descarregar"
                  >
                    <Download className="w-4 h-4" />
                  </Button>
                  <Link href={getTableUrl(table.number)} target="_blank">
                    <Button variant="outline" size="icon" className="h-8 w-8" title="Ver menu">
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="h-8 w-8 text-red-500 hover:text-red-600" 
                    onClick={() => deleteTable(table)}
                    title="Excluir"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {tables.length === 0 && (
          <div className="text-center py-12">
            <Grid3X3 className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <p className="text-gray-500 mb-2">Nenhuma mesa configurada</p>
            <p className="text-sm text-gray-400">Adicione mesas para gerar os QR Codes</p>
          </div>
        )}
      </main>

      {/* Bottom Nav Mobile */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg">
        <div className="grid grid-cols-4 gap-1 p-2">
          <Link href="/admin/dashboard">
            <Button variant="ghost" className="w-full flex-col h-auto py-2">
              <Home className="w-5 h-5" />
              <span className="text-[10px] mt-1">Início</span>
            </Button>
          </Link>
          <Link href="/admin/cozinha">
            <Button variant="ghost" className="w-full flex-col h-auto py-2">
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
            <Button variant="ghost" className="w-full flex-col h-auto py-2 text-emerald-600">
              <QrCode className="w-5 h-5" />
              <span className="text-[10px] mt-1">QR Codes</span>
            </Button>
          </Link>
        </div>
      </nav>

      {/* QR Detail Modal */}
      {showQRModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowQRModal(null)}>
          <Card className="w-full max-w-sm" onClick={e => e.stopPropagation()}>
            <CardHeader className="py-3 px-4 border-b">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Mesa {showQRModal.number}</CardTitle>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowQRModal(null)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <QRCodeGenerator
                restaurantSlug={restaurant?.slug}
                tableId={showQRModal.id}
                tableNumber={showQRModal.number}
                size={250}
              />
            </CardContent>
          </Card>
        </div>
      )}

      {/* Bulk Add Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowBulkModal(false)}>
          <Card className="w-full max-w-sm" onClick={e => e.stopPropagation()}>
            <CardHeader className="py-3 px-4 border-b">
              <div className="flex items-center justify-between">
                <CardTitle>Criar Várias Mesas</CardTitle>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowBulkModal(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <p className="text-sm text-gray-600">
                Crie várias mesas de uma vez especificando o intervalo.
              </p>
              <div className="flex gap-2 items-center">
                <div className="flex-1">
                  <label className="text-xs text-gray-500">De</label>
                  <Input
                    type="number"
                    min="1"
                    placeholder="1"
                    value={bulkAdd.from}
                    onChange={e => setBulkAdd(prev => ({ ...prev, from: e.target.value }))}
                  />
                </div>
                <span className="mt-4">até</span>
                <div className="flex-1">
                  <label className="text-xs text-gray-500">Até</label>
                  <Input
                    type="number"
                    min="1"
                    placeholder="10"
                    value={bulkAdd.to}
                    onChange={e => setBulkAdd(prev => ({ ...prev, to: e.target.value }))}
                  />
                </div>
              </div>
              <Button 
                onClick={addBulkTables} 
                disabled={adding}
                className="w-full bg-emerald-500 hover:bg-emerald-600"
              >
                {adding ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <Plus className="w-4 h-4 mr-2" />
                )}
                Criar Mesas
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
