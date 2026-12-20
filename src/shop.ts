import { randomUUID } from 'node:crypto';
import { addItem, type CartItem } from './cart.ts';
import { couponDiscount } from './coupons.ts';
import type { Order, OrderItem } from './orders.ts';
import { demoPayment, type Pay } from './payment.ts';
import type { Product } from './products.ts';
import { MemoryStore } from './store.ts';

export class ShopError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export interface CheckoutOptions {
  paymentToken: string;
  couponCode?: string;
}

export class Shop {
  private readonly store: MemoryStore;
  private readonly pay: Pay;

  constructor(store = new MemoryStore(), pay = demoPayment) {
    this.store = store;
    this.pay = pay;
  }

  listProducts(): Promise<Product[]> {
    return this.store.listProducts();
  }

  getCart(cartId: string): Promise<CartItem[]> {
    return this.store.getCart(cartId);
  }

  clearCart(cartId: string): Promise<void> {
    return this.store.setCart(cartId, []);
  }

  async addToCart(cartId: string, sku: string, quantity: number): Promise<CartItem[]> {
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      throw new ShopError(400, 'Quantity must be a positive integer');
    }
    if (!await this.store.getProduct(sku)) throw new ShopError(404, 'Product not found');

    const items = addItem(await this.getCart(cartId), sku, quantity);
    await this.store.setCart(cartId, items);
    return items;
  }

  async checkout(cartId: string, options: CheckoutOptions): Promise<Order> {
    const cart = await this.getCart(cartId);
    if (cart.length === 0) throw new ShopError(400, 'Cart is empty');

    const coupon = options.couponCode ? await this.store.getCoupon(options.couponCode) : undefined;
    if (options.couponCode && !coupon) throw new ShopError(400, 'Coupon not found');

    const items: OrderItem[] = [];
    const stockUpdates: { sku: string; stock: number }[] = [];
    for (const { sku, quantity } of cart) {
      const product = await this.store.getProduct(sku);
      if (!product || product.stock < quantity) throw new ShopError(409, 'Not enough stock');
      items.push({ sku, quantity, unitPriceCents: product.priceCents });
      stockUpdates.push({ sku, stock: product.stock - quantity });
    }

    const subtotalCents = items.reduce((sum, item) => sum + item.quantity * item.unitPriceCents, 0);
    const discountCents = coupon ? couponDiscount(coupon, subtotalCents) : 0;
    const totalCents = subtotalCents - discountCents;
    const payment = await this.pay({ token: options.paymentToken, amountCents: totalCents });
    if (!payment.approved) throw new ShopError(402, 'Payment declined');

    for (const { sku, stock } of stockUpdates) await this.store.setStock(sku, stock);
    const order: Order = {
      id: randomUUID(), cartId, items, subtotalCents, discountCents, totalCents,
      paymentReference: payment.reference,
    };
    await this.store.saveOrder(order);
    await this.clearCart(cartId);
    return order;
  }
}
