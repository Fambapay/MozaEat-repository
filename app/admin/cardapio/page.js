'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import ImageUploader from '@/components/ImageUploader';
import { 
  ArrowLeft, Plus, Pencil, Trash2, Loader2, Package,
  LayoutGrid, Save, X, Home, ChefHat, QrCode, Eye, EyeOff,
  GripVertical, FolderPlus, Check
} from 'lucide-react';

const TAGS = [
  { value: 'vegano', label: 'Vegano', color: 'bg-green-100 text-green-700' },
  { value: 'vegetariano', label: 'Vegetariano', color: 'bg-lime-100 text-lime-700' },
  { value: 'sem_gluten', label: 'Sem Glúten', color: 'bg-amber-100 text-amber-700' },
  { value: 'picante', label: 'Picante', color: 'bg-red-100 text-red-700' },
  { value: 'destaque', label: 'Destaque', color: 'bg-purple-100 text-purple-700' },
  { value: 'novo', label: 'Novo', color: 'bg-blue-100 text-blue-700' }
];

const CATEGORY_ICONS = ['🍽️', '🥗', '🍖', '🍝', '🍕', '🍔', '🌮', '🍣', '🥤', '🍺', '🍷', '🍰', '🍦', '☕', '🥪'];

export default function CardapioPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [activeTab, setActiveTab] = useState('products');
  const [showModal, setShowModal] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');

  const [productForm, setProductForm] = useState({ 
    name: '', 
    description: '', 
    price: '', 
    image: '', 
    categoryId: '', 
    tags: [],
    available: true
  });
  const [categoryForm, setCategoryForm] = useState({ name: '', icon: '🍽️', order: 0 });
  
  // Inline category creation (inside product modal)
  const [showInlineCategory, setShowInlineCategory] = useState(false);
  const [inlineCategoryForm, setInlineCategoryForm] = useState({ name: '', icon: '🍽️' });
  const [savingCategory, setSavingCategory] = useState(false);

  const token = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null;

  useEffect(() => {
    if (!token) { router.push('/admin'); return; }
    fetchData();
  }, [router, token]);

  const fetchData = async () => {
    try {
      const [catRes, prodRes] = await Promise.all([
        fetch('/api/admin/categories', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/products', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      if (catRes.ok && prodRes.ok) {
        const cats = await catRes.json();
        const prods = await prodRes.json();
        setCategories(cats.sort((a, b) => (a.order || 0) - (b.order || 0)));
        setProducts(prods);
      }
    } catch (error) {
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  // === PRODUTOS ===
  const openProductModal = (product = null) => {
    // Reset inline category form
    setShowInlineCategory(false);
    setInlineCategoryForm({ name: '', icon: '🍽️' });
    
    if (product) {
      setProductForm({ 
        name: product.name, 
        description: product.description || '', 
        price: product.price.toString(), 
        image: product.image || '', 
        categoryId: product.categoryId, 
        tags: product.tags || [],
        available: product.available !== false
      });
      setEditingItem(product);
    } else {
      setProductForm({ 
        name: '', 
        description: '', 
        price: '', 
        image: '', 
        categoryId: categories[0]?.id || '', 
        tags: [],
        available: true
      });
      setEditingItem(null);
    }
    setShowModal('product');
  };

  const saveProduct = async () => {
    if (!productForm.name || !productForm.price || !productForm.categoryId) {
      toast.error('Preencha nome, preço e categoria'); 
      return;
    }
    setSaving(true);
    try {
      const method = editingItem ? 'PUT' : 'POST';
      const url = editingItem ? `/api/admin/products/${editingItem.id}` : '/api/admin/products';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ...productForm,
          price: parseFloat(productForm.price)
        })
      });
      
      if (!response.ok) throw new Error((await response.json()).error);
      
      toast.success(editingItem ? 'Produto atualizado!' : 'Produto criado!');
      setShowModal(null);
      fetchData();
    } catch (e) {
      toast.error(e.message || 'Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (product) => {
    if (!confirm(`Excluir "${product.name}"?`)) return;
    try {
      await fetch(`/api/admin/products/${product.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Produto excluído!');
      fetchData();
    } catch {
      toast.error('Erro ao excluir');
    }
  };

  const toggleAvailability = async (product) => {
    try {
      await fetch(`/api/admin/products/${product.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...product, available: !product.available })
      });
      toast.success(product.available ? 'Produto marcado como esgotado' : 'Produto disponível novamente');
      fetchData();
    } catch {
      toast.error('Erro ao atualizar');
    }
  };

  // === INLINE CATEGORY (inside product modal) ===
  const saveInlineCategory = async () => {
    if (!inlineCategoryForm.name.trim()) {
      toast.error('Preencha o nome da categoria');
      return;
    }
    setSavingCategory(true);
    try {
      const response = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: inlineCategoryForm.name,
          icon: inlineCategoryForm.icon,
          order: categories.length
        })
      });
      
      if (!response.ok) throw new Error((await response.json()).error);
      
      const newCategory = await response.json();
      
      // Add to categories list and select it
      setCategories(prev => [...prev, newCategory]);
      setProductForm(prev => ({ ...prev, categoryId: newCategory.id }));
      
      // Reset inline form
      setShowInlineCategory(false);
      setInlineCategoryForm({ name: '', icon: '🍽️' });
      
      toast.success(`Categoria "${inlineCategoryForm.name}" criada!`);
    } catch (e) {
      toast.error(e.message || 'Erro ao criar categoria');
    } finally {
      setSavingCategory(false);
    }
  };

  // === CATEGORIAS ===
  const openCategoryModal = (category = null) => {
    if (category) {
      setCategoryForm({ name: category.name, icon: category.icon || '🍽️', order: category.order || 0 });
      setEditingItem(category);
    } else {
      setCategoryForm({ name: '', icon: '🍽️', order: categories.length });
      setEditingItem(null);
    }
    setShowModal('category');
  };

  const saveCategory = async () => {
    if (!categoryForm.name) {
      toast.error('Preencha o nome da categoria');
      return;
    }
    setSaving(true);
    try {
      const method = editingItem ? 'PUT' : 'POST';
      const url = editingItem ? `/api/admin/categories/${editingItem.id}` : '/api/admin/categories';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(categoryForm)
      });
      
      if (!response.ok) throw new Error((await response.json()).error);
      
      toast.success(editingItem ? 'Categoria atualizada!' : 'Categoria criada!');
      setShowModal(null);
      fetchData();
    } catch (e) {
      toast.error(e.message || 'Erro ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (category) => {
    const productsInCategory = products.filter(p => p.categoryId === category.id);
    if (productsInCategory.length > 0) {
      toast.error(`Não pode excluir. Esta categoria tem ${productsInCategory.length} produto(s)`);
      return;
    }
    if (!confirm(`Excluir categoria "${category.name}"?`)) return;
    try {
      await fetch(`/api/admin/categories/${category.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Categoria excluída!');
      fetchData();
    } catch {
      toast.error('Erro ao excluir');
    }
  };

  const toggleTag = (tag) => {
    setProductForm(prev => ({
      ...prev,
      tags: prev.tags.includes(tag) 
        ? prev.tags.filter(t => t !== tag)
        : [...prev.tags, tag]
    }));
  };

  const filteredProducts = selectedCategory === 'all' 
    ? products 
    : products.filter(p => p.categoryId === selectedCategory);

  const getCategoryName = (id) => categories.find(c => c.id === id)?.name || 'Sem categoria';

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
                <h1 className="text-lg font-bold">Cardápio</h1>
                <p className="text-xs text-gray-500">{products.length} produtos • {categories.length} categorias</p>
              </div>
            </div>
          </div>
        </div>
        
        {/* Tabs */}
        <div className="flex border-t">
          <button
            onClick={() => setActiveTab('products')}
            className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'products' 
                ? 'border-emerald-500 text-emerald-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Package className="w-4 h-4 inline mr-2" />
            Produtos
          </button>
          <button
            onClick={() => setActiveTab('categories')}
            className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'categories' 
                ? 'border-emerald-500 text-emerald-600' 
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <LayoutGrid className="w-4 h-4 inline mr-2" />
            Categorias
          </button>
        </div>
      </header>

      <main className="p-4 max-w-4xl mx-auto">
        {/* === PRODUTOS TAB === */}
        {activeTab === 'products' && (
          <>
            {/* Filter by Category */}
            <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
              <Button
                variant={selectedCategory === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory('all')}
                className={selectedCategory === 'all' ? 'bg-emerald-500 hover:bg-emerald-600' : ''}
              >
                Todos ({products.length})
              </Button>
              {categories.map(cat => (
                <Button
                  key={cat.id}
                  variant={selectedCategory === cat.id ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`whitespace-nowrap ${selectedCategory === cat.id ? 'bg-emerald-500 hover:bg-emerald-600' : ''}`}
                >
                  {cat.icon} {cat.name} ({products.filter(p => p.categoryId === cat.id).length})
                </Button>
              ))}
            </div>

            {/* Products List */}
            <div className="space-y-3">
              {filteredProducts.map(product => (
                <Card key={product.id} className={`overflow-hidden ${!product.available ? 'opacity-60' : ''}`}>
                  <div className="flex">
                    {/* Image */}
                    <div className="w-24 h-24 sm:w-32 sm:h-32 flex-shrink-0 bg-gray-100">
                      {product.image ? (
                        <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-3xl bg-gray-100">
                          🍽️
                        </div>
                      )}
                    </div>
                    
                    {/* Info */}
                    <div className="flex-1 p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-sm truncate">{product.name}</h3>
                            {!product.available && (
                              <Badge variant="destructive" className="text-xs">Esgotado</Badge>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5">{getCategoryName(product.categoryId)}</p>
                          {product.description && (
                            <p className="text-xs text-gray-400 mt-1 line-clamp-2">{product.description}</p>
                          )}
                          <div className="flex items-center gap-1 mt-2 flex-wrap">
                            <span className="font-bold text-emerald-600">{product.price.toLocaleString()} MZN</span>
                            {product.tags?.map(tag => {
                              const tagInfo = TAGS.find(t => t.value === tag);
                              return tagInfo ? (
                                <Badge key={tag} className={`${tagInfo.color} text-[10px] px-1.5`}>
                                  {tagInfo.label}
                                </Badge>
                              ) : null;
                            })}
                          </div>
                        </div>
                        
                        {/* Actions */}
                        <div className="flex flex-col gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => toggleAvailability(product)}
                            title={product.available ? 'Marcar esgotado' : 'Disponibilizar'}
                          >
                            {product.available ? (
                              <Eye className="w-4 h-4 text-emerald-500" />
                            ) : (
                              <EyeOff className="w-4 h-4 text-gray-400" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => openProductModal(product)}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-500 hover:text-red-600"
                            onClick={() => deleteProduct(product)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}

              {filteredProducts.length === 0 && (
                <div className="text-center py-12">
                  <Package className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                  <p className="text-gray-500">Nenhum produto</p>
                  <Button onClick={() => openProductModal()} className="mt-4 bg-emerald-500 hover:bg-emerald-600">
                    <Plus className="w-4 h-4 mr-2" />
                    Adicionar Produto
                  </Button>
                </div>
              )}
            </div>

            {/* FAB */}
            <Button
              onClick={() => openProductModal()}
              className="fixed right-4 bottom-20 md:bottom-6 w-14 h-14 rounded-full shadow-lg bg-emerald-500 hover:bg-emerald-600"
            >
              <Plus className="w-6 h-6" />
            </Button>
          </>
        )}

        {/* === CATEGORIAS TAB === */}
        {activeTab === 'categories' && (
          <>
            <div className="space-y-3">
              {categories.map((category, index) => (
                <Card key={category.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center text-xl">
                          {category.icon}
                        </div>
                        <div>
                          <h3 className="font-semibold">{category.name}</h3>
                          <p className="text-xs text-gray-500">
                            {products.filter(p => p.categoryId === category.id).length} produtos
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openCategoryModal(category)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500" onClick={() => deleteCategory(category)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {categories.length === 0 && (
                <div className="text-center py-12">
                  <LayoutGrid className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                  <p className="text-gray-500">Nenhuma categoria</p>
                </div>
              )}
            </div>

            {/* FAB */}
            <Button
              onClick={() => openCategoryModal()}
              className="fixed right-4 bottom-20 md:bottom-6 w-14 h-14 rounded-full shadow-lg bg-emerald-500 hover:bg-emerald-600"
            >
              <FolderPlus className="w-6 h-6" />
            </Button>
          </>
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
            <Button variant="ghost" className="w-full flex-col h-auto py-2 text-emerald-600">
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

      {/* === MODAL PRODUTO === */}
      {showModal === 'product' && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <CardHeader className="sticky top-0 bg-white z-10 border-b">
              <div className="flex items-center justify-between">
                <CardTitle>{editingItem ? 'Editar Produto' : 'Novo Produto'}</CardTitle>
                <Button variant="ghost" size="icon" onClick={() => setShowModal(null)}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              {/* Image Upload */}
              <div>
                <Label className="text-sm font-medium mb-2 block">Foto do Produto</Label>
                <ImageUploader
                  value={productForm.image}
                  onChange={(image) => setProductForm(prev => ({ ...prev, image }))}
                />
              </div>

              {/* Name */}
              <div>
                <Label className="text-sm">Nome *</Label>
                <Input
                  placeholder="Ex: Frango Grelhado"
                  value={productForm.name}
                  onChange={(e) => setProductForm(prev => ({ ...prev, name: e.target.value }))}
                  className="mt-1"
                />
              </div>

              {/* Description */}
              <div>
                <Label className="text-sm">Descrição</Label>
                <Textarea
                  placeholder="Descreva o produto..."
                  value={productForm.description}
                  onChange={(e) => setProductForm(prev => ({ ...prev, description: e.target.value }))}
                  className="mt-1"
                  rows={2}
                />
              </div>

              {/* Price */}
              <div>
                <Label className="text-sm">Preço (MZN) *</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={productForm.price}
                  onChange={(e) => setProductForm(prev => ({ ...prev, price: e.target.value }))}
                  className="mt-1"
                />
              </div>

              {/* Category */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label className="text-sm">Categoria *</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs text-emerald-600 hover:text-emerald-700"
                    onClick={() => setShowInlineCategory(true)}
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    Nova
                  </Button>
                </div>
                
                {/* Inline Category Creation */}
                {showInlineCategory && (
                  <div className="mb-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex gap-1 flex-wrap">
                        {CATEGORY_ICONS.slice(0, 8).map(icon => (
                          <button
                            key={icon}
                            type="button"
                            onClick={() => setInlineCategoryForm(prev => ({ ...prev, icon }))}
                            className={`w-8 h-8 text-lg rounded border-2 transition-all ${
                              inlineCategoryForm.icon === icon 
                                ? 'border-emerald-500 bg-white' 
                                : 'border-gray-200 bg-white hover:border-gray-300'
                            }`}
                          >
                            {icon}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Nome da categoria"
                        value={inlineCategoryForm.name}
                        onChange={(e) => setInlineCategoryForm(prev => ({ ...prev, name: e.target.value }))}
                        className="flex-1 h-9"
                      />
                      <Button
                        type="button"
                        size="sm"
                        className="bg-emerald-500 hover:bg-emerald-600 h-9"
                        onClick={saveInlineCategory}
                        disabled={savingCategory}
                      >
                        {savingCategory ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-9"
                        onClick={() => {
                          setShowInlineCategory(false);
                          setInlineCategoryForm({ name: '', icon: '🍽️' });
                        }}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
                
                <Select
                  value={productForm.categoryId}
                  onValueChange={(value) => setProductForm(prev => ({ ...prev, categoryId: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma categoria..." />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.icon} {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Tags */}
              <div>
                <Label className="text-sm">Tags</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {TAGS.map(tag => (
                    <Badge
                      key={tag.value}
                      className={`cursor-pointer transition-all ${
                        productForm.tags.includes(tag.value)
                          ? tag.color
                          : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                      }`}
                      onClick={() => toggleTag(tag.value)}
                    >
                      {tag.label}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Available Switch */}
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <Label className="text-sm font-medium">Disponível no cardápio</Label>
                  <p className="text-xs text-gray-500">Desactive se o produto estiver esgotado</p>
                </div>
                <Switch
                  checked={productForm.available}
                  onCheckedChange={(checked) => setProductForm(prev => ({ ...prev, available: checked }))}
                />
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <Button variant="outline" onClick={() => setShowModal(null)} className="flex-1">
                  Cancelar
                </Button>
                <Button onClick={saveProduct} disabled={saving} className="flex-1 bg-emerald-500 hover:bg-emerald-600">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-2" />Guardar</>}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* === MODAL CATEGORIA === */}
      {showModal === 'category' && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <CardHeader className="border-b">
              <div className="flex items-center justify-between">
                <CardTitle>{editingItem ? 'Editar Categoria' : 'Nova Categoria'}</CardTitle>
                <Button variant="ghost" size="icon" onClick={() => setShowModal(null)}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              {/* Icon Picker */}
              <div>
                <Label className="text-sm">Ícone</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {CATEGORY_ICONS.map(icon => (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => setCategoryForm(prev => ({ ...prev, icon }))}
                      className={`w-10 h-10 text-xl rounded-lg border-2 transition-all ${
                        categoryForm.icon === icon 
                          ? 'border-emerald-500 bg-emerald-50' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>

              {/* Name */}
              <div>
                <Label className="text-sm">Nome da Categoria *</Label>
                <Input
                  placeholder="Ex: Pratos Principais"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm(prev => ({ ...prev, name: e.target.value }))}
                  className="mt-1"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <Button variant="outline" onClick={() => setShowModal(null)} className="flex-1">
                  Cancelar
                </Button>
                <Button onClick={saveCategory} disabled={saving} className="flex-1 bg-emerald-500 hover:bg-emerald-600">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-2" />Guardar</>}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
