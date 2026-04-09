// All monetary values stored in dollars (not cents) in our DB.
// Convert to cents only when calling Stripe.
export const toCents = (dollars: number): number => Math.round(dollars * 100)
export const toDollars = (cents: number): number => cents / 100
export const formatMoney = (dollars: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(dollars)
