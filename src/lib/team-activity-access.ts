import { createHmac, timingSafeEqual } from "node:crypto";

export const TEAM_ACTIVITY_COOKIE = "team_activity_access";
export const TEAM_ACTIVITY_ACCESS_SECONDS = 10 * 60;

function signature(userId: string, expiresAt: number, secret: string) {
  return createHmac("sha256", secret).update(`${userId}:${expiresAt}`).digest("base64url");
}

export function createTeamActivityAccessToken(userId: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is required to unlock team activity.");
  const expiresAt = Math.floor(Date.now() / 1000) + TEAM_ACTIVITY_ACCESS_SECONDS;
  return `${expiresAt}.${signature(userId, expiresAt, secret)}`;
}

export function getTeamActivityAccessExpiry(token: string | undefined, userId: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || !token) return null;
  const [expiresText, suppliedSignature, extra] = token.split(".");
  if (extra !== undefined || !expiresText || !suppliedSignature) return null;

  const expiresAt = Number(expiresText);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now || expiresAt > now + TEAM_ACTIVITY_ACCESS_SECONDS) return null;

  const expected = Buffer.from(signature(userId, expiresAt, secret), "base64url");
  const supplied = Buffer.from(suppliedSignature, "base64url");
  return expected.length === supplied.length && timingSafeEqual(expected, supplied) ? expiresAt : null;
}

