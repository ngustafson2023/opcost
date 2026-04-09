/**
 * Validates CRON_SECRET on incoming cron requests.
 * Vercel sets the Authorization header automatically on cron triggers.
 */
export function validateCronSecret(request: Request): boolean {
  const authHeader = request.headers.get('authorization')
  return authHeader === `Bearer ${process.env.CRON_SECRET}`
}
