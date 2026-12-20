export interface Coupon {
  code: string;
  percentOff: number;
  expiresAt: number;
  minimumCents?: number;
}

export function couponDiscount(coupon: Coupon, subtotalCents: number, now = Date.now()): number {
  if (now >= coupon.expiresAt || subtotalCents < (coupon.minimumCents ?? 0)) return 0;
  return Math.floor(subtotalCents * coupon.percentOff / 100);
}
