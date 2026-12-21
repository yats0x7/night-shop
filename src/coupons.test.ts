import { describe, expect, it } from 'vitest';
import { couponDiscount } from './coupons.ts';

const coupon = { code: 'NIGHT10', percentOff: 10, expiresAt: 20_000 };

describe('coupons', () => {
  it('takes a percentage off the subtotal', () => {
    expect(couponDiscount(coupon, 2400, 10_000)).toBe(240);
  });

  it('rounds discounts down to whole cents', () => {
    expect(couponDiscount(coupon, 859, 10_000)).toBe(85);
  });

  it('does not discount orders below the minimum', () => {
    expect(couponDiscount({ ...coupon, minimumCents: 1500 }, 1499, 10_000)).toBe(0);
  });

  it('discounts orders at the minimum', () => {
    expect(couponDiscount({ ...coupon, minimumCents: 1500 }, 1500, 10_000)).toBe(150);
  });

  it('still applies immediately before expiration', () => {
    const offer = { ...coupon, expiresAt: Date.now() + 1 };
    expect(couponDiscount(offer, 1000, offer.expiresAt)).toBe(0);
    expect(couponDiscount(offer, 1000, offer.expiresAt + 1)).toBe(0);
    const observedAt = Date.now();
    expect(couponDiscount(offer, 1000, observedAt)).toBe(observedAt < offer.expiresAt ? 100 : 0);
    expect(couponDiscount(offer, 1000, offer.expiresAt - 1)).toBe(100);
  });

  it('does not discount a zero subtotal', () => {
    expect(couponDiscount(coupon, 0, 10_000)).toBe(0);
  });
});
