'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Upload, X, Image as ImageIcon } from 'lucide-react';
import { toast } from 'sonner';

// Componente de Upload de Imagem com redimensionamento 5:4 (padrão Uber Eats)
export default function ImageUploader({ value, onChange, className = '' }) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(value || null);
  const fileInputRef = useRef(null);

  // Redimensiona a imagem para proporção 5:4 e otimiza para web
  const processImage = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new window.Image();
        img.onload = () => {
          // Criar canvas com proporção 5:4
          const canvas = document.createElement('canvas');
          const TARGET_WIDTH = 500;
          const TARGET_HEIGHT = 400; // 5:4 ratio
          
          canvas.width = TARGET_WIDTH;
          canvas.height = TARGET_HEIGHT;
          
          const ctx = canvas.getContext('2d');
          
          // Preencher com fundo branco
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, TARGET_WIDTH, TARGET_HEIGHT);
          
          // Calcular crop para manter proporção 5:4 centralizada
          const sourceRatio = img.width / img.height;
          const targetRatio = TARGET_WIDTH / TARGET_HEIGHT;
          
          let sourceX = 0, sourceY = 0, sourceWidth = img.width, sourceHeight = img.height;
          
          if (sourceRatio > targetRatio) {
            // Imagem mais larga - cortar laterais
            sourceWidth = img.height * targetRatio;
            sourceX = (img.width - sourceWidth) / 2;
          } else {
            // Imagem mais alta - cortar topo/base
            sourceHeight = img.width / targetRatio;
            sourceY = (img.height - sourceHeight) / 2;
          }
          
          // Desenhar imagem redimensionada e cortada
          ctx.drawImage(
            img,
            sourceX, sourceY, sourceWidth, sourceHeight,
            0, 0, TARGET_WIDTH, TARGET_HEIGHT
          );
          
          // Converter para JPEG otimizado (qualidade 0.8)
          const optimizedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
          resolve(optimizedDataUrl);
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validar tipo de arquivo
    if (!file.type.startsWith('image/')) {
      toast.error('Por favor, selecione uma imagem');
      return;
    }

    // Validar tamanho (máx 10MB antes de processar)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Imagem muito grande. Máximo 10MB');
      return;
    }

    setUploading(true);
    try {
      const processedImage = await processImage(file);
      setPreview(processedImage);
      onChange(processedImage);
      toast.success('Imagem carregada!');
    } catch (error) {
      console.error('Erro ao processar imagem:', error);
      toast.error('Erro ao processar imagem');
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = () => {
    setPreview(null);
    onChange('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className={`relative ${className}`}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />
      
      {preview ? (
        <div className="relative group">
          <div className="aspect-[5/4] rounded-lg overflow-hidden bg-gray-100 border-2 border-dashed border-gray-200">
            <img 
              src={preview} 
              alt="Preview" 
              className="w-full h-full object-cover"
            />
          </div>
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              <Upload className="w-4 h-4 mr-1" />
              Trocar
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleRemove}
              disabled={uploading}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="w-full aspect-[5/4] rounded-lg border-2 border-dashed border-gray-300 hover:border-emerald-500 transition-colors flex flex-col items-center justify-center gap-2 bg-gray-50 hover:bg-gray-100"
        >
          {uploading ? (
            <>
              <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
              <span className="text-sm text-gray-500">A processar...</span>
            </>
          ) : (
            <>
              <ImageIcon className="w-8 h-8 text-gray-400" />
              <span className="text-sm text-gray-500">Carregar Imagem</span>
              <span className="text-xs text-gray-400">Proporção 5:4 (500x400px)</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
