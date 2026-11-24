import toast from "react-hot-toast";

// Dùng dải surrogate pair UTF-16 + ký tự BMP để tương thích cả target ES5 (không dùng regex flag /u)
const EMOJI_AND_ICON_REGEX =
  /(?:\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|\uD83E[\uDC00-\uDFFF]|[\u231A-\u23FF\u2600-\u27BF\uFE0F\u200D])/g;

const ERROR_OR_LOCKED_PREFIXES = ["❌", "⚠️", "⚠", "🔒"];

/**
 * Hiển thị toast theo chuẩn top-center của react-hot-toast,
 * loại bỏ toàn bộ icon/emoji trong nội dung và phân loại lỗi/cảnh báo/thành công.
 */
export function showTopToast(
  msg: string,
  type?: "success" | "error" | "warning" | "info"
) {
  const trimmed = msg.trim();
  const isErrorOrLocked = ERROR_OR_LOCKED_PREFIXES.some((prefix) =>
    trimmed.startsWith(prefix)
  );
  const isPending = trimmed.startsWith("⏳");

  const cleanText = trimmed
    .replace(EMOJI_AND_ICON_REGEX, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  if (type === "error" || type === "warning") {
    toast.error(cleanText, { duration: 3500 });
    return;
  }

  if (type === "success") {
    toast.success(cleanText, { duration: 3500 });
    return;
  }

  if (type === "info") {
    toast(cleanText, { duration: 3500 });
    return;
  }

  if (
    isErrorOrLocked ||
    /^(?:lỗi|không thể|thất bại)/i.test(cleanText)
  ) {
    toast.error(cleanText, { duration: 3500 });
    return;
  }

  if (isPending) {
    toast(cleanText, { duration: 3500 });
    return;
  }

  toast.success(cleanText, { duration: 3500 });
}
