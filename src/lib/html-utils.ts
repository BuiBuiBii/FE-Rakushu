/**
 * Strip rich-text HTML tags (e.g. <p>, <br>, <strong>, <ul>, <li>) into clean readable plain text
 * while preserving paragraph/line breaks and decoding common HTML entities.
 */
export function stripHtmlToPlainText(raw?: string | null): string {
  if (!raw) return "";

  const text = raw
    // Preserve line breaks for block/break tags
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/\s*(p|div|li|h[1-6]|blockquote)\s*>/gi, "\n")
    .replace(/<\s*li[^>]*>/gi, "• ")
    // Strip all remaining HTML tags
    .replace(/<[^>]+>/g, "")
    // Decode common HTML entities
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    // Normalize whitespace & excess newlines
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return text;
}
