import { describe, expect, it } from 'vitest';
import { Shop } from './shop.ts';

const shop = new Shop();
const cartId = 'guest';

describe('carts', () => {
  it('starts with no items', async () => {
    expect(await shop.getCart(cartId)).toEqual([]);
  });

  it('stores a selected product', async () => {
    const item = { sku: 'mug', quantity: 2 };
    expect(await shop.addToCart(cartId, item.sku, item.quantity)).toEqual([item]);
    expect(await shop.getCart(cartId)).toEqual([item]);
  });

  it('leaves no items after clearing', async () => {
    await shop.clearCart(cartId);
    expect(await shop.getCart(cartId)).toEqual([]);
  });

  it('adds to the quantity when the SKU is already present', async () => {
    const basket = new Shop();
    await basket.addToCart(cartId, 'mug', 1);
    expect(await basket.addToCart(cartId, 'mug', 2)).toEqual([{ sku: 'mug', quantity: 3 }]);
  });

  it('keeps different SKUs on separate lines', async () => {
    const basket = new Shop();
    await basket.addToCart(cartId, 'mug', 1);
    expect(await basket.addToCart(cartId, 'tea', 2)).toEqual([
      { sku: 'mug', quantity: 1 }, { sku: 'tea', quantity: 2 },
    ]);
  });

  it('rejects nonpositive and fractional quantities', async () => {
    const basket = new Shop();
    for (const quantity of [0, -1, 1.5]) {
      await expect(basket.addToCart(cartId, 'mug', quantity)).rejects.toMatchObject({ status: 400 });
    }
    expect(await basket.getCart(cartId)).toEqual([]);
  });

  it('does not allow unknown products into the cart', async () => {
    await expect(new Shop().addToCart(cartId, 'missing', 1)).rejects.toMatchObject({ status: 404 });
  });
});
