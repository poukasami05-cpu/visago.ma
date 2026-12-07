import type Redis from 'ioredis';
import { OTP_CONTACT_RATE_LIMIT } from '../config/otp-contact-rate-limit';
import type { OtpContactRateLimiter } from '../repositories/ports';
import { randomId } from '../lib/crypto';

const RATE_LIMIT_SCRIPT = `
local now = tonumber(ARGV[1])
local fifteen_minutes_ago = now - tonumber(ARGV[3])
local one_day_ago = now - tonumber(ARGV[5])

redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', one_day_ago)

local recent_count = redis.call(
  'ZCOUNT',
  KEYS[1],
  '(' .. fifteen_minutes_ago,
  now
)
local daily_count = redis.call('ZCOUNT', KEYS[1], '(' .. one_day_ago, now)

if recent_count >= tonumber(ARGV[4]) or daily_count >= tonumber(ARGV[6]) then
  redis.call('PEXPIRE', KEYS[1], tonumber(ARGV[5]) + 1000)
  return 0
end

redis.call('ZADD', KEYS[1], now, ARGV[2])
redis.call('PEXPIRE', KEYS[1], tonumber(ARGV[5]) + 1000)
return 1
`;

export class RedisOtpContactRateLimiter implements OtpContactRateLimiter {
  constructor(private readonly redis: Redis) {}

  async allowSend(contactHash: string, now: Date): Promise<boolean> {
    const result = await this.redis.eval(
      RATE_LIMIT_SCRIPT,
      1,
      `visago:otp-contact:${contactHash}`,
      now.getTime(),
      `${now.getTime()}:${randomId()}`,
      OTP_CONTACT_RATE_LIMIT.fifteenMinutesMs,
      OTP_CONTACT_RATE_LIMIT.fifteenMinutesMax,
      OTP_CONTACT_RATE_LIMIT.oneDayMs,
      OTP_CONTACT_RATE_LIMIT.oneDayMax,
    );
    return result === 1;
  }
}
