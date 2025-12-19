# 🍽️ MozaEat - Checklist Completo de Funcionalidades

## 📊 Estado Atual do Sistema

### ✅ FUNCIONALIDADES IMPLEMENTADAS E A FUNCIONAR

#### Landing Page (Página Inicial)
- [x] Hero section com chamada para ação
- [x] Seção de funcionalidades
- [x] Seção de planos/preços
- [x] Botão de registo/login
- [x] Localização em Português de Moçambique

#### Sistema de Autenticação
- [x] Login de administrador de restaurante (`/admin`)
- [x] Login de proprietário da plataforma (`/owner`)
- [x] Tokens de sessão (JWT para owner, Base64 para admin)
- [x] Impersonação: Owner pode aceder painel de qualquer restaurante

#### Painel do Proprietário (Super Admin) - `/owner`
- [x] Dashboard com estatísticas agregadas
- [x] Lista de todos os restaurantes
- [x] Botão "Gerir" para impersonar restaurantes
- [x] Contagem de restaurantes, assinaturas ativas, pedidos

#### Painel do Administrador do Restaurante - `/admin`
- [x] Dashboard principal (`/admin/dashboard`)
- [x] Gestão do Cardápio (`/admin/cardapio`)
  - [x] CRUD de produtos
  - [x] Criar categorias inline
  - [x] Tags (vegano, sem glúten, destaque, etc.)
  - [x] Toggle de disponibilidade (Esgotado)
- [x] Gestão de Mesas (`/admin/mesas`)
  - [x] Adicionar/remover mesas
  - [x] Gerar QR Codes
- [x] Sistema de Cozinha (KDS) (`/admin/cozinha`)
  - [x] Visualização de pedidos em tempo real
  - [x] Atualização de status (Novo → Preparando → Pronto → Entregue)

#### Menu do Cliente (após scan QR)
- [x] Página de Boas-vindas com:
  - [x] Banner/Hero elegante
  - [x] Nome e logo do restaurante
  - [x] Informações úteis (Wi-Fi, horário, localização, redes sociais)
  - [x] Botão "Ver Cardápio"
  - [x] Indicador da mesa
- [x] Cardápio digital com categorias
- [x] Carrinho de compras
- [x] Envio de pedido para cozinha
- [x] Visualização da comanda (histórico de pedidos)
- [x] Chamar empregado
- [x] Solicitar conta (Cartão, Dinheiro, M-Pesa)

#### Pagamentos (Stripe)
- [x] Integração básica configurada
- [x] Checkout session
- [x] Webhook configurado
- [x] Planos de assinatura (Básico, Gourmet, Premium)

---

### ⚠️ PROBLEMAS CONHECIDOS A CORRIGIR

#### Prioridade Alta (P0)
- [ ] **Deploy para Vercel** - As alterações locais precisam ser enviadas para o GitHub
  - Usar "Save to Github" no Emergent
  - Verificar se Vercel faz deploy automático
  
- [ ] **Variáveis de Ambiente no Vercel** - Confirmar que todas estão configuradas:
  - `MONGO_URL` (MongoDB Atlas connection string)
  - `JWT_SECRET` (para autenticação do owner)
  - `STRIPE_SECRET_KEY`
  - `STRIPE_PUBLISHABLE_KEY`
  - `STRIPE_WEBHOOK_SECRET`
  - `NEXT_PUBLIC_BASE_URL`

#### Prioridade Média (P1)
- [ ] **Erro ao carregar menu em alguns restaurantes** - Verificar formato de dados
- [ ] **Owner credentials hardcoded** - Mover para variáveis de ambiente:
  - `OWNER_EMAIL`
  - `OWNER_PASSWORD` (ou hash)

---

### 🔨 FUNCIONALIDADES PENDENTES (Sugeridas pelo Utilizador)

#### Gestão de Inventário Avançada
- [ ] Upload de imagem com redimensionamento automático (5:4)
- [ ] Variações de preço por tamanho (Pequeno/Médio/Grande)
- [ ] Gestão de stock com alertas

#### QR Codes Seguros
- [ ] Token de segurança único por mesa
- [ ] Validação do token na API
- [ ] Prevenção de pedidos falsos

#### Melhorias UX/UI
- [ ] Redesign do dashboard admin
- [ ] Notificações push para novos pedidos
- [ ] Som de alerta na cozinha

---

### 🧪 TESTES NECESSÁRIOS

#### Fluxo do Cliente
- [ ] Escanear QR → Ver welcome → Ver cardápio → Adicionar items → Enviar pedido
- [ ] Chamar empregado
- [ ] Solicitar conta com cada método de pagamento

#### Fluxo do Admin
- [ ] Login → Dashboard → Adicionar produto → Ver em tempo real
- [ ] Atualizar status de pedido no KDS
- [ ] Gerar QR code e testar

#### Fluxo do Owner
- [ ] Login → Ver estatísticas → Impersonar restaurante → Fazer ação

#### Fluxo de Pagamento
- [ ] Criar conta → Escolher plano → Checkout Stripe → Webhook → Ativar assinatura

---

### 📁 ESTRUTURA DE FICHEIROS PRINCIPAIS

```
/app
├── app/
│   ├── [restaurantSlug]/mesa/[tableNumber]/page.js  ← Menu cliente + Welcome
│   ├── admin/
│   │   ├── cardapio/page.js     ← Gestão de produtos
│   │   ├── cozinha/page.js      ← KDS (Kitchen Display)
│   │   ├── dashboard/page.js    ← Dashboard admin
│   │   ├── mesas/page.js        ← Gestão de mesas/QR
│   │   └── page.js              ← Login admin
│   ├── api/[[...path]]/route.js ← API monolítica
│   ├── owner/
│   │   ├── dashboard/page.js    ← Dashboard super admin
│   │   └── page.js              ← Login owner
│   ├── planos/page.js           ← Página de planos
│   └── page.js                  ← Landing page
├── lib/
│   ├── auth.js                  ← Auth admin (Base64)
│   ├── ownerAuth.js             ← Auth owner (JWT)
│   ├── db.js                    ← Conexão MongoDB
│   ├── stripe.js                ← Helpers Stripe
│   └── seedData.js              ← Dados demo
└── .env                         ← Variáveis de ambiente
```

---

### 🔑 CREDENCIAIS DE TESTE

#### Owner (Super Admin)
- URL: `/owner`
- Email: `arnaldomeque33@gmail.com`
- Password: `Tentaacertar1@`

#### Demo Restaurant Admin
- URL: `/admin`
- Email: `demo@mozaeat.com`
- Password: `demo123`

#### Menu Demo Cliente
- URL: `/demo/mesa/1`

---

### 📋 PRÓXIMOS PASSOS IMEDIATOS

1. **[ ] Fazer "Save to Github"** para enviar alterações
2. **[ ] Verificar deploy no Vercel**
3. **[ ] Configurar variáveis de ambiente no Vercel** (se não estiverem)
4. **[ ] Testar fluxo completo no ambiente de produção**
5. **[ ] Popular base de dados de produção** (executar `/api/demo/setup`)

---

### 💡 RECOMENDAÇÕES FUTURAS

1. **Refatorar API** - Dividir `/api/[[...path]]/route.js` em ficheiros separados
2. **Adicionar testes automatizados**
3. **Implementar cache Redis** para performance
4. **Adicionar relatórios** de vendas e analytics
5. **App mobile** para empregados/cozinha
6. **Integração M-Pesa** real (pagamento direto)

---

*Última atualização: 18 de Dezembro de 2025*
