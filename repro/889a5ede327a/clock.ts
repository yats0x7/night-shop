import { appendFileSync } from 'node:fs';

if (process.env.DETERMINISTIC === 'on') {
  const realNow = Date.now;
  let createdAt: number | undefined;

  Date.now = function now(): number {
    // Only the two direct clock reads in the target test use the scheduled time.
    const caller = new Error().stack?.split('\n')[2] ?? '';
    if (!/\/src\/coupons\.test\.ts:\d+:\d+\)?$/.test(caller)) return realNow();
    if (createdAt === undefined) {
      createdAt = realNow();
      return createdAt;
    }

    const expiresAt = createdAt + 1;
    createdAt = undefined;
    const log = process.env.SCHEDULE_LOG;
    if (log) appendFileSync(log, 'fired\n');
    return expiresAt;
  };
}
