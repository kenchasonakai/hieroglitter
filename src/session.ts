const encoder = new TextEncoder();

export const SESSION_COOKIE = "hieroglitter_session";
export const FLASH_COOKIE = "hieroglitter_flash";
export const DEV_SESSION_SECRET = "hieroglitter-dev-session";

export type FlashKind = "success" | "danger";

async function sign(value: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  let binary = "";
  for (const byte of new Uint8Array(signature)) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function safeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return mismatch === 0;
}

export async function sealSession(userId: number, secret: string): Promise<string> {
  const payload = String(userId);
  return `${payload}.${await sign(payload, secret)}`;
}

export async function openSession(token: string | undefined, secret: string): Promise<number | null> {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!/^[1-9]\d*$/.test(payload)) return null;
  const expected = await sign(payload, secret);
  if (!safeEqual(signature, expected)) return null;
  return Number(payload);
}

export function parseFlash(value: string | undefined): FlashKind | null {
  if (value === "success" || value === "danger") return value;
  return null;
}
