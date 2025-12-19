import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-12-18.acacia'
});

export default stripe;

// Plan configurations - Single plan in MZN (Metical)
export const PLANS = {
  gourmet: {
    id: 'gourmet',
    name: 'Plano Gourmet',
    description: 'Tudo que você precisa para digitalizar seu restaurante',
    price: 5000, // 5.000 MZN
    currency: 'mzn',
    priceId: null, // Will be created dynamically
    features: [
      'Mesas ilimitadas',
      'Menu digital completo',
      'Pedidos em tempo real',
      'QR Codes personalizados',
      'KDS (Kitchen Display System)',
      'Fotos nos produtos',
      'Múltiplos usuários',
      'Relatórios e estatísticas',
      'Suporte prioritário'
    ],
    limits: {
      maxTables: 999,
      canUploadImages: true,
      multipleUsers: true,
      advancedReports: true
    },
    popular: true
  }
};

// Get or create a Stripe price for a plan
export async function getOrCreatePrice(planId) {
  const plan = PLANS[planId];
  if (!plan) throw new Error('Plano não encontrado');

  // Search for existing product
  const products = await stripe.products.list({ limit: 100 });
  let product = products.data.find(p => p.metadata.planId === planId);

  if (!product) {
    // Create product
    product = await stripe.products.create({
      name: `MozaEat ${plan.name}`,
      description: plan.description,
      metadata: { planId }
    });
  }

  // Search for existing price
  const prices = await stripe.prices.list({ product: product.id, limit: 100 });
  let price = prices.data.find(p => p.active && p.unit_amount === Math.round(plan.price * 100));

  if (!price) {
    // Create price (monthly recurring)
    price = await stripe.prices.create({
      product: product.id,
      unit_amount: Math.round(plan.price * 100),
      currency: plan.currency || 'mzn',
      recurring: {
        interval: 'month'
      },
      metadata: { planId }
    });
  }

  return price;
}

// Create checkout session
export async function createCheckoutSession({ customerId, restaurantId, planId, successUrl, cancelUrl, customerEmail }) {
  const price = await getOrCreatePrice(planId);

  const sessionParams = {
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [{
      price: price.id,
      quantity: 1
    }],
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      restaurantId,
      planId
    },
    subscription_data: {
      metadata: {
        restaurantId,
        planId
      }
    }
  };

  if (customerId) {
    sessionParams.customer = customerId;
  } else if (customerEmail) {
    // For subscription mode, we need customer email instead of customer_creation
    sessionParams.customer_email = customerEmail;
  }

  const session = await stripe.checkout.sessions.create(sessionParams);
  return session;
}

// Create customer portal session
export async function createPortalSession(customerId, returnUrl) {
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl
  });
  return session;
}

// Get subscription details
export async function getSubscription(subscriptionId) {
  try {
    return await stripe.subscriptions.retrieve(subscriptionId);
  } catch (error) {
    return null;
  }
}

export { stripe };
