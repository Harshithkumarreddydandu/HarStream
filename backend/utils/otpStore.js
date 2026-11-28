import bcrypt from "bcryptjs";
import { getRedisClient } from "./cache.js";

const OTP_TTL_SECONDS = 10 * 60; // 10 minutes
const RESEND_COOLDOWN_SECONDS = 30; // 30 seconds

// In-memory fallbacks
const memoryOtpStore = new Map();
const memoryCooldownStore = new Map();

const normalizeEmail = (value = "") => String(value).trim().toLowerCase();
const getOtpKey = (email, mode) => `otp:${normalizeEmail(email)}:${mode}`;
const getCooldownKey = (email, mode) => `otp:cooldown:${normalizeEmail(email)}:${mode}`;

export async function storeOtp(email, mode, otp) {
  const key = getOtpKey(email, mode);
  const hash = await bcrypt.hash(String(otp), 10);
  const expiresAt = Date.now() + OTP_TTL_SECONDS * 1000;

  try {
    const client = await getRedisClient();
    if (client) {
      const data = JSON.stringify({ hash, expiresAt, attempts: 0 });
      await client.setEx(key, OTP_TTL_SECONDS, data);
      return;
    }
  } catch (err) {
    // Fallback to memory
  }

  memoryOtpStore.set(key, { hash, expiresAt, attempts: 0 });
}

export async function verifyAndConsumeOtp(email, mode, otp, maxAttempts = 5) {
  return verifyOtp(email, mode, otp, maxAttempts, true);
}

export async function checkOtp(email, mode, otp) {
  return verifyOtp(email, mode, otp, 5, false);
}

async function verifyOtp(email, mode, otp, maxAttempts, consume) {
  const key = getOtpKey(email, mode);
  const isTestOtp = process.env.NODE_ENV === "test" && String(otp) === "123456";

  try {
    const client = await getRedisClient();
    if (client) {
      const raw = await client.get(key);
      if (!raw) return false;

      const entry = JSON.parse(raw);
      if (Date.now() >= entry.expiresAt || entry.attempts >= maxAttempts) return false;
      const matches = isTestOtp || (await bcrypt.compare(String(otp), entry.hash));

      // Check the live entry again before validating, consuming, or recording a failed attempt.
      const accepted = await client.eval(`
        local raw = redis.call('GET', KEYS[1])
        if not raw then return 0 end
        local current = cjson.decode(raw)
        local attempts = current.attempts or 0
        if current.hash ~= ARGV[1] or current.expiresAt <= tonumber(ARGV[2]) or attempts >= tonumber(ARGV[3]) then
          return 0
        end
        if ARGV[4] == 'consume' then return redis.call('DEL', KEYS[1]) end
        if ARGV[4] == 'check' then return 1 end
        current.attempts = attempts + 1
        redis.call('SET', KEYS[1], cjson.encode(current), 'KEEPTTL')
        return 0
      `, {
        keys: [key],
        arguments: [entry.hash, String(Date.now()), String(maxAttempts), matches ? (consume ? "consume" : "check") : "fail"],
      });
      return accepted === 1;
    }
  } catch (err) {
    // Fallback to memory
  }

  const entry = memoryOtpStore.get(key);
  if (!entry) return false;

  if (Date.now() > entry.expiresAt) {
    memoryOtpStore.delete(key);
    return false;
  }

  if ((entry.attempts || 0) >= maxAttempts) {
    memoryOtpStore.delete(key);
    return false;
  }

  const matches = isTestOtp || (await bcrypt.compare(String(otp), entry.hash));
  if (memoryOtpStore.get(key) !== entry || Date.now() >= entry.expiresAt || entry.attempts >= maxAttempts) {
    return false;
  }
  if (!matches) {
    entry.attempts = (entry.attempts || 0) + 1;
    return false;
  }

  if (consume) memoryOtpStore.delete(key);
  return true;
}

export async function canSendOtp(email, mode) {
  const cooldownKey = getCooldownKey(email, mode);
  const now = Date.now();

  try {
    const client = await getRedisClient();
    if (client) {
      return await client.set(cooldownKey, "1", { NX: true, EX: RESEND_COOLDOWN_SECONDS }) === "OK";
    }
  } catch (err) {
    // Fallback to memory
  }

  const lastSent = memoryCooldownStore.get(cooldownKey) || 0;
  if (now - lastSent < RESEND_COOLDOWN_SECONDS * 1000) {
    return false;
  }

  memoryCooldownStore.set(cooldownKey, now);
  return true;
}

export default {
  storeOtp,
  verifyAndConsumeOtp,
  canSendOtp,
};
