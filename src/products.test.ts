import { describe, expect, it } from 'vitest';
import { Shop } from './shop.ts';
import { MemoryStore } from './store.ts';

describe('products', () => {
  it('lists the configured catalog', async () => {
    const shop = new Shop(new MemoryStore([
      { sku: 'tea', name: 'Tea', priceCents: 850, stock: 4 },
      { sku: 'mug', name: 'Mug', priceCents: 1200, stock: 2 },
    ]));
    expect(await shop.listProducts()).toEqual([
      { sku: 'tea', name: 'Tea', priceCents: 850, stock: 4 },
      { sku: 'mug', name: 'Mug', priceCents: 1200, stock: 2 },
    ]);
  });

  it('lists no products for an empty catalog', async () => {
    expect(await new Shop(new MemoryStore([])).listProducts()).toEqual([]);
  });

  it('returns no record for an unknown SKU', async () => {
    expect(await new MemoryStore().getProduct('missing')).toBeUndefined();
  });

  it('lists items with no available units', async () => {
    const store = new MemoryStore();
    await store.setStock('mug', 0);
    expect(await store.listProducts()).toContainEqual(expect.objectContaining({ sku: 'mug', stock: 0 }));
  });

  it('does not persist edits to a returned product', async () => {
    const store = new MemoryStore([{ sku: 'mug', name: 'Mug', priceCents: 1200, stock: 2 }]);
    const products = await store.listProducts();
    products[0].stock = 99;
    expect(await store.getProduct('mug')).toMatchObject({ stock: 2 });
  });
});
