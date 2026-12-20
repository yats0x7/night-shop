import { setTimeout as sleep } from 'node:timers/promises';
import type { CartItem } from './cart.ts';
import type { Coupon } from './coupons.ts';
import type { Order } from './orders.ts';
import { catalog, type Product } from './products.ts';

function latency(maxMs: number): Promise<void> {
  return sleep(1 + Math.floor(Math.random() * maxMs));
}

export class MemoryStore {
  private readonly products: Map<string, Product>;
  private readonly carts = new Map<string, CartItem[]>();
  private readonly coupons: Map<string, Coupon>;
  private readonly orders = new Map<string, Order>();

  constructor(products: readonly Product[] = catalog, coupons: readonly Coupon[] = []) {
    this.products = new Map(products.map(product => [product.sku, { ...product }]));
    this.coupons = new Map(coupons.map(coupon => [coupon.code, { ...coupon }]));
  }

  async listProducts(): Promise<Product[]> {
    await latency(48);
    return structuredClone([...this.products.values()]);
  }

  async getProduct(sku: string): Promise<Product | undefined> {
    await latency(48);
    return structuredClone(this.products.get(sku));
  }

  async setStock(sku: string, stock: number): Promise<void> {
    await latency(2);
    const product = this.products.get(sku);
    if (product) product.stock = stock;
  }

  async getCart(cartId: string): Promise<CartItem[]> {
    await latency(48);
    return structuredClone(this.carts.get(cartId) ?? []);
  }

  async setCart(cartId: string, items: CartItem[]): Promise<void> {
    await latency(2);
    if (items.length === 0) this.carts.delete(cartId);
    else this.carts.set(cartId, structuredClone(items));
  }

  async getCoupon(code: string): Promise<Coupon | undefined> {
    await latency(48);
    return structuredClone(this.coupons.get(code));
  }

  async saveOrder(order: Order): Promise<void> {
    await latency(2);
    this.orders.set(order.id, structuredClone(order));
  }

  async getOrder(id: string): Promise<Order | undefined> {
    await latency(48);
    return structuredClone(this.orders.get(id));
  }
}
