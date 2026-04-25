import Stripe from 'stripe';

export const stripe = new Stripe((process.env.STRIPE_SECRET_KEY || '').trim(), {
  apiVersion: '2023-08-16',
});

export const STRIPE_PRICES = {
  pro: (process.env.STRIPE_PRICE_PRO || '').trim(),
  premium: (process.env.STRIPE_PRICE_PREMIUM || '').trim(),
  annuel: (process.env.STRIPE_PRICE_ANNUEL || '').trim(),
} as const;

export type PlanId = keyof typeof STRIPE_PRICES;

export const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || '';
