export interface Product {
  sku: string;
  name: string;
  priceCents: number;
  stock: number;
}

export const catalog: readonly Product[] = [
  { sku: 'mug', name: 'Midnight mug', priceCents: 1200, stock: 8 },
  { sku: 'tea', name: 'Moonrise tea', priceCents: 850, stock: 12 },
  { sku: 'lamp', name: 'Desk lamp', priceCents: 3400, stock: 1 },
];
