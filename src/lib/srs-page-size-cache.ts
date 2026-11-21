/**
 * srs-page-size-cache.ts
 * Quản lý bộ nhớ đệm (in-memory cache) cho số lượng thẻ từ vựng hiển thị mỗi trang trên sổ tay SRS (8, 16, 32, 52)
 * và vị trí chỉ số từ vựng đang xem trên thẻ Trọng tâm ôn tập (spotlightIndex).
 *
 * Quy tắc hoạt động:
 * 1. Duy trì giá trị đã chọn (16, 32, 52 và spotlightIndex hiện tại) khi điều hướng nội bộ trong SRS (ví dụ: mở chi tiết từ vựng /srs/detail/[id] rồi bấm quay lại).
 * 2. Tự động reset về mặc định 8 thẻ và spotlightIndex = 0 khi:
 *    - F5 hoặc tải lại / reset trên trình duyệt (in-memory JS bundle tự động khởi tạo lại).
 *    - Người dùng chuyển sang tab trình duyệt khác rồi quay lại (lắng nghe document.visibilityState === "hidden").
 *    - Người dùng chuyển sang module / trang khác bên ngoài SRS trong ứng dụng (ví dụ: sang Dashboard, Video bài học...).
 */

export const DEFAULT_SRS_PAGE_SIZE = 8;
export const SRS_PAGE_SIZE_OPTIONS = [8, 12, 16, 24, 32, 52] as const;

let cachedPageSize: number = DEFAULT_SRS_PAGE_SIZE;
let cachedSpotlightIndex: number = 0;
let isInternalSrsTransition = false;

// Đăng ký lắng nghe sự kiện visibilitychange trên trình duyệt (chuyển đổi tab trình duyệt)
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      // Khi tab bị ẩn (người dùng chuyển sang tab khác trong trình duyệt hoặc thu nhỏ cửa sổ)
      cachedPageSize = DEFAULT_SRS_PAGE_SIZE;
      cachedSpotlightIndex = 0;
    }
  });
}

/**
 * Lấy kích thước trang SRS hiện tại từ bộ nhớ đệm
 */
export function getCachedSrsPageSize(): number {
  return cachedPageSize;
}

/**
 * Cập nhật kích thước trang người dùng vừa chọn (8, 16, 32, 52)
 */
export function setCachedSrsPageSize(size: number): void {
  cachedPageSize = size;
}

/**
 * Lấy chỉ số từ vựng trọng tâm hiện tại từ bộ nhớ đệm
 */
export function getCachedSpotlightIndex(): number {
  return cachedSpotlightIndex;
}

/**
 * Cập nhật chỉ số từ vựng trọng tâm đang xem
 */
export function setCachedSpotlightIndex(index: number): void {
  cachedSpotlightIndex = Math.max(0, index);
}

/**
 * Đánh dấu đang điều hướng nội bộ trong SRS (xem chi tiết từ vựng, bắt đầu quiz, flashcards)
 * để tránh bị reset kích thước trang và vị trí thẻ trọng tâm khi component unmount.
 */
export function markSrsInternalNavigation(): void {
  isInternalSrsTransition = true;
}

/**
 * Reset kích thước trang về mặc định (8) và vị trí thẻ trọng tâm về 0
 */
export function resetSrsPageSizeCache(): void {
  cachedPageSize = DEFAULT_SRS_PAGE_SIZE;
  cachedSpotlightIndex = 0;
  isInternalSrsTransition = false;
}

/**
 * Dọn dẹp khi unmount trang /srs:
 * Nếu không phải điều hướng nội bộ trong SRS (người dùng bấm sang Dashboard, Video, v.v.), reset về mặc định.
 */
export function handleSrsPageUnmount(): void {
  if (!isInternalSrsTransition) {
    if (typeof window !== "undefined") {
      const nextPath = window.location.pathname;
      if (!nextPath.startsWith("/srs")) {
        resetSrsPageSizeCache();
      }
    } else {
      resetSrsPageSizeCache();
    }
  }
  isInternalSrsTransition = false;
}
