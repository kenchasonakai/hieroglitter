// 漢字は Unicode の漢字すべて（拡張漢字や 々 を含む）を受け付ける。
const ALLOWED_BODY =
  /^[a-zA-Z\u3041-\u3096\u30A1-\u30FA\u30FC\p{Script=Han}?？！!。、,.\s\-]+$/u;

export const MAX_BODY_LENGTH = 2000;

export function validateBody(body: string): string | null {
  const value = body.replaceAll("\r\n", "\n");
  if (value.trim() === "") return "empty";
  if (value.length > MAX_BODY_LENGTH) return "invalid";
  if (!ALLOWED_BODY.test(value)) return "invalid";
  return null;
}
