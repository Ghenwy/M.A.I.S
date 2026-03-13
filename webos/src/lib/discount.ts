/**
 * Apply discount based on customer tier.
 *
 * Throws an error if price is non-positive.
 *
 * @param price - The original price (must be > 0)
 * @param tier - Customer tier: 'premium' (20% off), 'standard' (10% off), 'free' (no discount)
 * @returns Discounted price based on tier
 * @throws Error if price <= 0
 */
export function applyDiscount(price: number, tier: 'premium' | 'standard' | 'free'): number {
  if (price <= 0) throw new Error('Price must be positive');
  if (tier === 'premium') return price * 0.80;
  if (tier === 'standard') return price * 0.90;
  return price;
}
