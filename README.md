# 🍽️ MozaEat - Sistema de Pedidos via QR Code

Sistema SaaS completo para restaurantes fazerem pedidos digitais através de QR Code nas mesas.

![MozaEat](https://img.shields.io/badge/MozaEat-v1.0-green)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-green)
![Stripe](https://img.shields.io/badge/Stripe-Payments-purple)

## 🚀 Funcionalidades

### Para Clientes
- 📱 Escanear QR Code da mesa
- 👋 Página de boas-vindas com informações do restaurante
- 🍽️ Cardápio digital interativo com categorias
- 🛒 Carrinho de compras
- 📝 Envio de pedidos em tempo real
- 🔔 Chamar empregado
- 💳 Solicitar conta (Cartão, Dinheiro, M-Pesa)

### Para Restaurantes
- 📊 Dashboard com estatísticas
- 🍕 Gestão completa do cardápio (CRUD)
- 🏷️ Tags (Vegano, Sem Glúten, Destaque, etc.)
- 🪑 Gestão de mesas e QR Codes
- 👨‍🍳 Sistema de Cozinha (KDS) em tempo real
- ✅ Atualização de status dos pedidos

### Para a Plataforma (Owner)
- 📈 Dashboard com métricas agregadas
- 🏢 Lista de todos os restaurantes
- 🔐 Impersonação para suporte

## 🛠️ Tecnologias

- **Frontend:** Next.js 14, React, Tailwind CSS, shadcn/ui
- **Backend:** Next.js API Routes
- **Database:** MongoDB Atlas
- **Pagamentos:** Stripe (Subscriptions)
- **Autenticação:** JWT + Custom Tokens

## 📦 Instalação

### 1. Clone o repositório
```bash
git clone https://github.com/seu-usuario/mozaeat.git
cd mozaeat
```

### 2. Instale as dependências
```bash
yarn install
```

### 3. Configure as variáveis de ambiente
```bash
cp .env.example .env
```

Edite o ficheiro `.env` com as suas credenciais:
- `MONGO_URL` - Connection string do MongoDB Atlas
- `STRIPE_SECRET_KEY` - Chave secreta do Stripe
- `STRIPE_PUBLISHABLE_KEY` - Chave pública do Stripe
- `STRIPE_WEBHOOK_SECRET` - Secret do webhook Stripe
- `JWT_SECRET` - Chave secreta para tokens JWT
- `NEXT_PUBLIC_BASE_URL` - URL do seu deploy

### 4. Execute em desenvolvimento
```bash
yarn dev
```

### 5. Acesse
- Landing Page: http://localhost:3000
- Admin: http://localhost:3000/admin
- Owner: http://localhost:3000/owner

## 🚀 Deploy no Vercel

1. Faça push do código para o GitHub
2. Conecte o repositório ao Vercel
3. Configure as variáveis de ambiente no Vercel
4. Deploy automático!

### Variáveis de Ambiente no Vercel
```
MONGO_URL=mongodb+srv://...
NEXT_PUBLIC_BASE_URL=https://seu-app.vercel.app
STRIPE_SECRET_KEY=sk_live_...
STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
JWT_SECRET=sua-chave-secreta
```

## 📁 Estrutura do Projeto

```
/app
├── app/
│   ├── [restaurantSlug]/mesa/[tableNumber]/  # Menu do cliente
│   ├── admin/                                 # Painel do restaurante
│   │   ├── cardapio/                         # Gestão de produtos
│   │   ├── cozinha/                          # KDS
│   │   ├── dashboard/                        # Dashboard
│   │   └── mesas/                            # Gestão de mesas
│   ├── api/[[...path]]/                      # API Routes
│   ├── owner/                                # Super Admin
│   └── planos/                               # Página de planos
├── components/ui/                            # Componentes shadcn
├── lib/                                      # Utilitários
│   ├── auth.js                              # Autenticação admin
│   ├── ownerAuth.js                         # Autenticação owner
│   ├── db.js                                # Conexão MongoDB
│   └── stripe.js                            # Helpers Stripe
└── public/                                   # Assets estáticos
```

## 🔑 Credenciais de Teste

### Owner (Super Admin)
- URL: `/owner`
- Email: `arnaldomeque33@gmail.com`
- Password: `Tentaacertar1@`

### Restaurante Demo
- URL: `/admin`
- Email: `demo@mozaeat.com`
- Password: `demo123`

### Menu Cliente Demo
- URL: `/demo/mesa/1`

## 📄 Licença

Este projeto é proprietário. Todos os direitos reservados.

## 🤝 Suporte

Para suporte, entre em contacto através do email: arnaldomeque33@gmail.com

---

Feito com ❤️ em Moçambique 🇲🇿
