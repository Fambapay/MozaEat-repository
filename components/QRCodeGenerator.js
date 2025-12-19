'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Download, Printer, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';

// Gerador de QR Code dinâmico usando Canvas
// Aceita restaurant_slug e table_id como parâmetros
export default function QRCodeGenerator({ 
  restaurantSlug, 
  tableId, 
  tableNumber,
  size = 200,
  showActions = true,
  className = ''
}) {
  const canvasRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState(null);

  // URL fixa da comanda viva
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const menuUrl = `${baseUrl}/${restaurantSlug}/mesa/${tableNumber}`;

  useEffect(() => {
    generateQRCode();
  }, [restaurantSlug, tableNumber, size]);

  const generateQRCode = async () => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    // Configurar tamanho do canvas
    canvas.width = size;
    canvas.height = size;

    // Usar API externa para gerar o QR code e desenhar no canvas
    const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(menuUrl)}&format=png&margin=10`;
    
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      // Fundo branco
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, size, size);
      
      // Desenhar QR code
      ctx.drawImage(img, 0, 0, size, size);
      
      // Guardar data URL
      setQrDataUrl(canvas.toDataURL('image/png'));
    };
    img.src = qrApiUrl;
  };

  const downloadQR = () => {
    if (!qrDataUrl) return;
    
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${restaurantSlug}-mesa-${tableNumber}-qrcode.png`;
    link.click();
    toast.success('QR Code descarregado!');
  };

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(menuUrl);
      setCopied(true);
      toast.success('Link copiado!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Erro ao copiar');
    }
  };

  const printQR = () => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>QR Code - Mesa ${tableNumber}</title>
          <style>
            body {
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              margin: 0;
              font-family: Arial, sans-serif;
            }
            .container {
              text-align: center;
              padding: 40px;
              border: 3px solid #10b981;
              border-radius: 20px;
            }
            img {
              width: 250px;
              height: 250px;
            }
            h1 {
              margin: 20px 0 5px;
              font-size: 32px;
              color: #1f2937;
            }
            p {
              margin: 0;
              color: #6b7280;
              font-size: 14px;
            }
            .brand {
              margin-top: 15px;
              font-size: 12px;
              color: #10b981;
              font-weight: bold;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <img src="${qrDataUrl}" alt="QR Code" />
            <h1>Mesa ${tableNumber}</h1>
            <p>Escaneie para ver o cardápio e fazer pedidos</p>
            <p class="brand">Powered by MozaEat</p>
          </div>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className={`flex flex-col items-center ${className}`}>
      {/* Canvas para o QR Code */}
      <div className="bg-white p-3 rounded-xl shadow-sm border">
        <canvas
          ref={canvasRef}
          width={size}
          height={size}
          className="rounded-lg"
        />
      </div>

      {/* Info da mesa */}
      <div className="mt-3 text-center">
        <p className="font-bold text-lg">Mesa {tableNumber}</p>
        <p className="text-xs text-gray-500 break-all max-w-[200px]">{menuUrl}</p>
      </div>

      {/* Ações */}
      {showActions && (
        <div className="flex gap-2 mt-3">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={copyUrl}
            className="text-xs"
          >
            {copied ? <Check className="w-3 h-3 mr-1" /> : <Copy className="w-3 h-3 mr-1" />}
            {copied ? 'Copiado!' : 'Copiar'}
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={downloadQR}
            className="text-xs"
          >
            <Download className="w-3 h-3 mr-1" />
            Baixar
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={printQR}
            className="text-xs"
          >
            <Printer className="w-3 h-3 mr-1" />
            Imprimir
          </Button>
        </div>
      )}
    </div>
  );
}

// Função utilitária para gerar múltiplos QR codes
export function generateBulkQRCodes(restaurantSlug, tables, onProgress) {
  return new Promise((resolve) => {
    const results = [];
    let processed = 0;
    
    tables.forEach((table, index) => {
      const menuUrl = `${window.location.origin}/${restaurantSlug}/mesa/${table.number}`;
      const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(menuUrl)}&format=png&margin=10`;
      
      results.push({
        tableId: table.id,
        tableNumber: table.number,
        menuUrl,
        qrCodeUrl: qrApiUrl
      });
      
      processed++;
      if (onProgress) onProgress(processed, tables.length);
      
      if (processed === tables.length) {
        resolve(results);
      }
    });
  });
}

// Função para imprimir todos os QR codes de uma vez
export function printAllQRCodes(restaurantName, restaurantSlug, tables) {
  const qrCodes = tables.map(table => {
    const menuUrl = `${window.location.origin}/${restaurantSlug}/mesa/${table.number}`;
    const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(menuUrl)}&format=png&margin=10`;
    return { ...table, menuUrl, qrApiUrl };
  });

  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>QR Codes - ${restaurantName}</title>
        <style>
          * { box-sizing: border-box; }
          body {
            font-family: Arial, sans-serif;
            padding: 20px;
            margin: 0;
          }
          h1 {
            text-align: center;
            color: #1f2937;
            margin-bottom: 30px;
          }
          .grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 20px;
          }
          .qr-card {
            border: 2px solid #e5e7eb;
            border-radius: 15px;
            padding: 20px;
            text-align: center;
            page-break-inside: avoid;
          }
          .qr-card img {
            width: 180px;
            height: 180px;
          }
          .qr-card h2 {
            margin: 15px 0 5px;
            font-size: 24px;
            color: #1f2937;
          }
          .qr-card p {
            margin: 0;
            color: #6b7280;
            font-size: 12px;
          }
          .brand {
            color: #10b981;
            font-weight: bold;
            margin-top: 10px;
          }
          @media print {
            .grid {
              grid-template-columns: repeat(2, 1fr);
            }
            .qr-card {
              break-inside: avoid;
            }
          }
        </style>
      </head>
      <body>
        <h1>${restaurantName}</h1>
        <div class="grid">
          ${qrCodes.map(qr => `
            <div class="qr-card">
              <img src="${qr.qrApiUrl}" alt="QR Code Mesa ${qr.number}" />
              <h2>Mesa ${qr.number}</h2>
              <p>Escaneie para ver o cardápio</p>
              <p class="brand">MozaEat</p>
            </div>
          `).join('')}
        </div>
        <script>
          window.onload = function() { 
            setTimeout(function() { window.print(); }, 500);
          }
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
}
