import cron from 'node-cron'
import prisma from '../config/prisma'

// Every hour: delete CLI login sessions that have expired.
// (This used to piggy-back on the BullMQ "rollover" worker.)
cron.schedule('0 * * * *', async () => {
  try {
    const { count } = await prisma.cliSession.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    })
    if (count > 0) console.log(`[Cleanup] Removed ${count} expired CLI session(s)`)
  } catch (err) {
    console.error('[Cleanup] CLI session cleanup failed:', err)
  }
})

console.log('[Cleanup] Cron job started (runs hourly)')
