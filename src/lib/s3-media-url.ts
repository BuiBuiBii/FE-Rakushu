/**
 * Helpers dùng chung để xử lý S3 Presigned URL cho video/audio trong Quiz & Lịch sử Quiz:
 * - Kiểm tra hạn X-Amz-Date + X-Amz-Expires (trừ sớm 30s)
 * - Tách URL gốc (bỏ query/hash) để tránh remount <video> khi BE ký lại URL cùng 1 file S3
 * - Gắn Media Fragment #t=<seconds> để trình duyệt nhảy thẳng tới đoạn cần phát
 */

export function isS3PresignedUrlExpired(
  url?: string | null,
  bufferSeconds = 30
): boolean {
  if (!url || typeof url !== "string") return false;
  if (!url.includes("X-Amz-Expires") || !url.includes("X-Amz-Date")) return false;
  const matchDate = url.match(
    /X-Amz-Date=(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/
  );
  const matchExp = url.match(/X-Amz-Expires=(\d+)/);
  if (matchDate && matchExp) {
    const [, y, m, d, h, min, s] = matchDate;
    const signedAt = Date.UTC(+y, +m - 1, +d, +h, +min, +s);
    const expiresSeconds = parseInt(matchExp[1], 10);
    const expiresAt = signedAt + expiresSeconds * 1000;
    return Date.now() >= expiresAt - bufferSeconds * 1000;
  }
  return false;
}

export function getMediaBaseUrl(url?: string | null): string {
  if (!url) return "";
  return url.split("#")[0].split("?")[0];
}

export function appendMediaStartFragment(url: string, startSec: number): string {
  if (!url || startSec <= 0 || url.includes("#")) return url;
  return `${url}#t=${Number(startSec.toFixed(2))}`;
}
