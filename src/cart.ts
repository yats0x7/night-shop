export interface CartItem {
  sku: string;
  quantity: number;
}

export function addItem(items: CartItem[], sku: string, quantity: number): CartItem[] {
  const existing = items.find(item => item.sku === sku);
  if (!existing) return [...items, { sku, quantity }];
  return items.map(item => item.sku === sku ? { sku, quantity: item.quantity + quantity } : item);
}
