import { describe, expect, it, vi } from 'vitest';
import type { PaymentRequest, PaymentResult } from './payment.ts';
import { Shop } from './shop.ts';
import { MemoryStore } from './store.ts';

const payment = { paymentToken: 'demo' };
const shopper = 'guest';

function setup() {
  const store = new MemoryStore(undefined, [
    { code: 'NIGHT10', percentOff: 10, expiresAt: Infinity },
  ]);
  const pay = vi.fn(async (_request: PaymentRequest): Promise<PaymentResult> => ({
    approved: true, reference: 'receipt-1',
  }));
  return { store, shop: new Shop(store, pay), pay };
}

describe('checkout', () => {
  it('records an order with the purchased quantities and prices', async () => {
    const { shop, store } = setup();
    await shop.addToCart(shopper, 'mug', 2);
    await shop.addToCart(shopper, 'tea', 1);
    const order = await shop.checkout(shopper, payment);
    expect(order).toMatchObject({
      cartId: shopper,
      items: [
        { sku: 'mug', quantity: 2, unitPriceCents: 1200 },
        { sku: 'tea', quantity: 1, unitPriceCents: 850 },
      ],
      subtotalCents: 3250,
      totalCents: 3250,
      paymentReference: 'receipt-1',
    });
    expect(await store.getOrder(order.id)).toEqual(order);
  });

  it('charges the discounted total', async () => {
    const { shop, pay } = setup();
    await shop.addToCart(shopper, 'mug', 2);
    const order = await shop.checkout(shopper, { ...payment, couponCode: 'NIGHT10' });
    expect(order).toMatchObject({ discountCents: 240, totalCents: 2160 });
    expect(pay).toHaveBeenCalledExactlyOnceWith({ token: 'demo', amountCents: 2160 });
  });

  it('clears the cart and deducts purchased stock', async () => {
    const { shop, store } = setup();
    await shop.addToCart(shopper, 'mug', 2);
    await shop.checkout(shopper, payment);
    expect(await shop.getCart(shopper)).toEqual([]);
    expect(await store.getProduct('mug')).toMatchObject({ stock: 6 });
  });

  it('rejects an empty cart without charging', async () => {
    const { shop, pay } = setup();
    await expect(shop.checkout(shopper, payment)).rejects.toMatchObject({ status: 400 });
    expect(pay).not.toHaveBeenCalled();
  });

  it('rejects quantities above available stock without charging', async () => {
    const { shop, pay } = setup();
    await shop.addToCart(shopper, 'lamp', 2);
    await expect(shop.checkout(shopper, payment)).rejects.toMatchObject({ status: 409 });
    expect(pay).not.toHaveBeenCalled();
  });

  it('keeps the cart and stock when payment is declined', async () => {
    const store = new MemoryStore();
    const shop = new Shop(store);
    await shop.addToCart(shopper, 'mug', 1);
    await expect(shop.checkout(shopper, { paymentToken: 'declined' })).rejects.toMatchObject({ status: 402 });
    expect(await shop.getCart(shopper)).toEqual([{ sku: 'mug', quantity: 1 }]);
    expect(await store.getProduct('mug')).toMatchObject({ stock: 8 });
  });

  it('rejects an unknown coupon without charging', async () => {
    const { shop, pay } = setup();
    await shop.addToCart(shopper, 'mug', 1);
    await expect(shop.checkout(shopper, { ...payment, couponCode: 'MISSING' })).rejects.toMatchObject({ status: 400 });
    expect(pay).not.toHaveBeenCalled();
  });

  it('sells the last item only once', async () => {
    const shop = new Shop();
    await shop.addToCart('alex', 'lamp', 1);
    await shop.addToCart('sam', 'lamp', 1);
    const results = await Promise.allSettled([
      shop.checkout('alex', payment),
      shop.checkout('sam', payment),
    ]);
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter(result => result.status === 'rejected')).toEqual([
      expect.objectContaining({ reason: expect.objectContaining({ status: 409 }) }),
    ]);
  });
});
