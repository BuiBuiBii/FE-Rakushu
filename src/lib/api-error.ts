/**
 * Chuẩn hóa và trích xuất thông báo lỗi từ phản hồi RFC 7807 (application/problem+json)
 * Hỗ trợ các mã lỗi HTTP: 400 (Bad Request / Validation), 401 (Unauthorized), 403 (Forbidden), 404 (Not Found), 409 (Conflict), 500 (Internal Server Error)
 * Tự động chuyển đổi các thông báo lỗi, tiêu đề và lỗi validation sang tiếng Việt thân thiện, rõ ràng.
 */

export interface ProblemDetailsResponse {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  errorCode?: string;
  message?: string | string[];
  error?: string | Record<string, unknown>;
  errors?: Record<string, string[] | string>;
  [key: string]: unknown;
}

// 1. Bảng ánh xạ mã lỗi hệ thống (errorCode) sang tiếng Việt rõ ràng, thân thiện
const ERROR_CODE_MAP: Record<string, string> = {
  // Authentication & Authorization
  "AUTH.INVALID_CREDENTIALS": "Email hoặc mật khẩu không chính xác. Vui lòng thử lại!",
  "AUTH.USER_NOT_FOUND": "Không tìm thấy tài khoản với email này.",
  "AUTH.EMAIL_ALREADY_EXISTS": "Địa chỉ email này đã được sử dụng bởi một tài khoản khác.",
  "AUTH.EMAIL_NOT_VERIFIED": "Email chưa được xác thực. Vui lòng xác thực tài khoản để tiếp tục.",
  "AUTH.EMAIL_ALREADY_VERIFIED": "Email này đã được xác thực trước đó. Bạn có thể tiến hành đăng nhập ngay!",
  "AUTH.INVALID_OTP": "Mã xác thực không chính xác hoặc đã hết hạn.",
  "AUTH.OTP_EXPIRED": "Mã xác thực đã hết hạn. Vui lòng yêu cầu gửi lại mã mới.",
  "AUTH.MAX_OTP_ATTEMPTS": "Bạn đã nhập sai mã xác thực quá số lần cho phép. Vui lòng yêu cầu gửi lại mã mới!",
  "AUTH.ACCOUNT_LOCKED": "Tài khoản của bạn đã bị tạm khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.",
  "AUTH.ACCOUNT_DISABLED": "Tài khoản của bạn đã bị vô hiệu hóa.",
  "AUTH.UNAUTHORIZED": "Bạn chưa được cấp quyền truy cập hoặc phiên đăng nhập đã hết hạn.",
  "AUTH.TOKEN_EXPIRED": "Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.",
  "AUTH.REFRESH_TOKEN_INVALID": "Phiên làm việc không hợp lệ hoặc đã kết thúc. Vui lòng đăng nhập lại.",
  "AUTH.PASSWORD_TOO_WEAK": "Mật khẩu quá yếu. Mật khẩu cần có ít nhất 6 ký tự.",
  "AUTH.CURRENT_PASSWORD_INCORRECT": "Mật khẩu hiện tại không chính xác. Vui lòng kiểm tra lại!",

  // Plan & Entitlements
  "PLAN.NOT_FOUND": "Không tìm thấy gói dịch vụ yêu cầu.",
  "PLAN.ALREADY_EXISTS": "Mã gói dịch vụ hoặc tên gói đã tồn tại trong hệ thống.",
  "PLAN.CANNOT_DELETE_ACTIVE_SUBSCRIBERS": "Không thể xóa gói đang có học viên đăng ký hoạt động.",
  "ENTITLEMENT.NOT_FOUND": "Không tìm thấy quyền lợi tính năng trong gói.",
  "ENTITLEMENT.ALREADY_EXISTS": "Tính năng này đã được thiết lập quyền lợi trong gói dịch vụ.",
  "FEATURE.NOT_FOUND": "Không tìm thấy tính năng yêu cầu.",
  "FEATURE.ALREADY_EXISTS": "Mã tính năng (Code) đã tồn tại trong hệ thống.",
  "FEATURE.CANNOT_DELETE_IN_USE": "Không thể xóa tính năng đang được áp dụng trong các gói cước.",

  // User & Roles
  "USER.NOT_FOUND": "Không tìm thấy người dùng trong hệ thống.",
  "ROLE.NOT_FOUND": "Không tìm thấy vai trò người dùng tương ứng.",
  "USER.UPDATE_FAILED": "Không thể cập nhật thông tin người dùng.",

  // Profile & Learner
  "PROFILE.NOT_FOUND": "Không tìm thấy hồ sơ người dùng trong hệ thống.",
  "PROFILE.ALREADY_EXISTS": "Hồ sơ của bạn đã được khởi tạo trước đó.",
  "PROFILE.UPDATE_FAILED": "Cập nhật thông tin hồ sơ thất bại. Vui lòng thử lại!",
  "PROFILE.INVALID_DATA": "Dữ liệu hồ sơ học viên không hợp lệ. Vui lòng kiểm tra lại!",
  // SRS & Spaced Repetition System (SAVED_ITEM, SRS & QUIZ_ATTEMPT)
  "SAVED_ITEM.ALREADY_EXISTS": "Từ vựng này đã được lưu trong Sổ tay ôn tập của bạn rồi.",
  "SAVED_ITEM.NOT_FOUND": "Không tìm thấy thẻ từ vựng trong sổ tay của bạn.",
  "SRS.ITEM_NOT_FOUND": "Không tìm thấy thẻ từ vựng với ID đã chỉ định hoặc không thuộc về bạn.",
  "SRS.INVALID_STATUS": "Trạng thái bộ lọc từ vựng không hợp lệ.",
  "SRS.ITEM_NOT_REVIEWABLE": "Từ vựng đang bị tạm dừng hoặc đã xóa, không thể tham gia ôn tập.",
  "SRS.INVALID_ITEM_STATUS_TRANSITION": "Thao tác chuyển đổi trạng thái thẻ từ vựng không hợp lệ.",
  "SRS.ITEM_ALREADY_IGNORED": "Thẻ từ vựng này đã được xóa trước đó.",
  "SRS.NO_DUE_ITEMS": "Hiện tại không có từ vựng nào đến hạn ôn tập để tạo bài kiểm tra.",
  "QUIZ_ATTEMPT.ACTIVE_ATTEMPT_EXISTS": "Bạn đang có một bài thi đang dở dang chưa hoàn tất. Vui lòng tiếp tục làm bài hoặc hủy bài thi cũ trước khi tạo bài mới.",
  "QUIZ_ATTEMPT.EXPIRED": "Thời gian làm bài thi (60 phút) đã hết hạn. Bài thi đã tự động bị hủy theo quy định.",
  "QUIZ_ATTEMPT.NO_MISTAKES": "Chúc mừng! Bạn đã trả lời chính xác 100%, không có câu sai nào để thi lại.",
  "QUIZ_ATTEMPT.NOT_FOUND": "Không tìm thấy bài thi với mã đã cung cấp.",
  "QUIZ_ATTEMPT.ATTEMPT_NOT_COMPLETED": "Bài thi trước chưa được nộp hoàn thành, không thể xem kết quả hoặc thi lại.",
  "QUIZ_ATTEMPT.NO_MISTAKES_TO_RETRY": "Chúc mừng! Bạn đã trả lời đúng 100%, không có câu sai nào để thi lại.",
  "QUIZ_ATTEMPT.INVALID_RETRY_MODE": "Chế độ thi lại không hợp lệ.",


  // Payments & Subscriptions
  "PAYMENT.FAILED": "Giao dịch thanh toán không thành công. Vui lòng thử lại!",
  "PAYMENT.ORDER_NOT_FOUND": "Không tìm thấy thông tin đơn hàng.",
  "SUBSCRIPTION.ALREADY_ACTIVE": "Bạn hiện đang có một gói dịch vụ đang hoạt động.",

  // Video & Series Management
  "VIDEO.NOT_FOUND": "Không tìm thấy video bài học yêu cầu.",
  "VIDEO.ALREADY_EXISTS": "Video bài học này đã tồn tại trong hệ thống.",
  "VIDEO.UPLOAD_FAILED": "Tải video lên hệ thống thất bại. Vui lòng thử lại!",
  "VIDEO.UPDATE_FAILED": "Cập nhật thông tin video thất bại. Vui lòng thử lại!",
  "VIDEO.DELETE_FAILED": "Xóa video thất bại. Vui lòng thử lại!",
  "VIDEO.INVALID_DATA": "Dữ liệu video bài học không hợp lệ. Vui lòng kiểm tra lại!",
  "SERIES.NOT_FOUND": "Không tìm thấy series yêu cầu.",
  "CATEGORY.NOT_FOUND": "Không tìm thấy thể loại nội dung yêu cầu.",
};

// 2. Bảng dịch các câu thông báo detail tiếng Anh chuẩn từ Backend sang tiếng Việt
// (Không cần thêm dấu chấm "." ở cuối vì hệ thống sẽ tự động chuẩn hóa trước khi tra cứu)
const DETAIL_TRANSLATIONS: Record<string, string> = {
  // Hồ sơ học viên (Endpoint POST/PUT /api/profile)
  "profile not found": "Không tìm thấy thông tin hồ sơ học viên.",
  "profile already exists": "Hồ sơ của bạn đã được khởi tạo trước đó.",
  "learner profile not found": "Không tìm thấy thông tin hồ sơ học tập của bạn.",
  "failed to create profile": "Không thể khởi tạo hồ sơ học tập. Vui lòng thử lại sau!",
  "failed to update profile": "Không thể cập nhật hồ sơ học viên. Vui lòng thử lại sau!",

  // Xác thực đăng nhập
  "invalid email or password": "Email hoặc mật khẩu không chính xác.",
  "wrong password": "Mật khẩu không chính xác.",
  "user not found": "Tài khoản không tồn tại trên hệ thống.",
  "user does not exist": "Tài khoản không tồn tại trên hệ thống.",
  "email already exists": "Địa chỉ email đã được sử dụng.",
  "email is already taken": "Địa chỉ email này đã được sử dụng bởi tài khoản khác.",
  "email is already verified": "Email này đã được xác thực trước đó. Bạn có thể tiến hành đăng nhập!",
  "email is already confirmed": "Email này đã được xác thực trước đó. Bạn có thể tiến hành đăng nhập!",
  "user is already verified": "Tài khoản này đã được xác thực trước đó.",
  "user is already confirmed": "Tài khoản này đã được xác thực trước đó.",
  "email is not verified": "Email chưa được xác thực. Vui lòng xác thực tài khoản để tiếp tục.",
  "email not confirmed": "Vui lòng xác nhận email trước khi đăng nhập.",
  "account is locked": "Tài khoản đã bị tạm khóa.",
  "account is disabled": "Tài khoản đã bị vô hiệu hóa.",

  // Xác thực mã OTP / Email Verification (Endpoint verify)
  "invalid verification code": "Mã xác thực không chính xác hoặc đã hết hạn.",
  "invalid code": "Mã xác thực không chính xác hoặc đã hết hạn.",
  "verification code is invalid or has expired": "Mã xác thực không chính xác hoặc đã hết hạn.",
  "verification code has expired": "Mã xác thực đã hết hạn. Vui lòng bấm gửi lại mã mới!",
  "code has expired": "Mã xác thực đã hết hạn. Vui lòng bấm gửi lại mã mới!",
  "token is invalid or expired": "Mã xác thực không hợp lệ hoặc đã hết hạn.",
  "refresh token is invalid or expired": "Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.",
  "current password is not correct": "Mật khẩu hiện tại không đúng.",
  "the current password is incorrect": "Mật khẩu hiện tại không chính xác.",
  "too many attempts": "Bạn đã nhập sai mã xác thực quá nhiều lần. Vui lòng gửi lại mã mới!",
  "max attempts reached": "Đã vượt quá số lần nhập mã xác thực. Vui lòng gửi lại mã mới!",

  // Quản lý Video & Tải lên
  "video not found": "Không tìm thấy thông tin video bài học.",
  "failed to upload video": "Tải video lên hệ thống thất bại. Vui lòng thử lại sau!",
  "failed to update video": "Cập nhật video bài học thất bại. Vui lòng thử lại sau!",
  "failed to create video": "Khởi tạo bài học thất bại. Vui lòng thử lại sau!",
  "series not found": "Không tìm thấy series yêu cầu.",
  "category not found": "Không tìm thấy thể loại bài học yêu cầu.",

  // Quyền hạn & Lỗi hệ thống
  "unauthorized": "Bạn không có quyền thực hiện thao tác này.",
  "forbidden": "Truy cập bị từ chối.",
  "access denied": "Bạn không có quyền truy cập chức năng này.",
  "conflict": "Dữ liệu bị xung đột hoặc đã tồn tại trên hệ thống.",
  "an unexpected error occurred": "Hệ thống gặp sự cố bất ngờ. Vui lòng thử lại sau!",
  "internal server error": "Máy chủ đang gặp sự cố nội bộ. Vui lòng thử lại sau!",
  "object reference not set to an instance of an object": "Lỗi xử lý dữ liệu từ máy chủ. Vui lòng liên hệ quản trị viên!",
};

// 3. Các title chung chung của RFC 7807 cần bỏ qua để ưu tiên thông điệp cụ thể
const GENERIC_TITLES = new Set([
  "validation",
  "validation error",
  "one or more validation errors occurred.",
  "bad request",
  "unauthorized",
  "forbidden",
  "conflict",
  "not found",
  "internal server error",
  "error",
]);

/**
 * Tự động phân tích và dịch các câu validation tiếng Anh thường gặp sang tiếng Việt
 */
function translateEnglishValidation(message: string): string {
  if (!message || typeof message !== "string") return message;
  const trimmed = message.trim();
  // Chuẩn hóa: chuyển chữ thường và loại bỏ các dấu chấm câu ở cuối
  const normalized = trimmed.toLowerCase().replace(/\.+$/, "");

  // Kiểm tra bảng tra cứu chính xác
  if (DETAIL_TRANSLATIONS[normalized]) {
    return DETAIL_TRANSLATIONS[normalized];
  }

  // 1. Lỗi liên quan đến xác thực Email / OTP (Endpoint verify)
  if (/already\s+(been\s+)?(verified|confirmed)/i.test(trimmed)) {
    return "Email này đã được xác thực trước đó. Bạn có thể tiến hành đăng nhập ngay!";
  }
  if (/invalid\s+(verification\s+)?code/i.test(trimmed) || /code\s+is\s+invalid/i.test(trimmed)) {
    return "Mã xác thực không chính xác hoặc đã hết hạn. Vui lòng kiểm tra lại!";
  }
  if (/code\s+(has\s+)?expired/i.test(trimmed) || /expired\s+(verification\s+)?code/i.test(trimmed)) {
    return "Mã xác thực đã hết hạn. Vui lòng bấm gửi lại mã mới!";
  }
  if (/too\s+many\s+attempts|max(imum)?\s+attempts/i.test(trimmed)) {
    return "Bạn đã nhập sai mã quá số lần cho phép. Vui lòng yêu cầu gửi lại mã mới!";
  }

  // 2. Lỗi trường bắt buộc nhập (Required fields)
  if (/the\s+email\s+field\s+is\s+required/i.test(trimmed)) {
    return "Vui lòng nhập địa chỉ email.";
  }
  if (/the\s+code\s+field\s+is\s+required/i.test(trimmed)) {
    return "Vui lòng nhập đầy đủ 6 chữ số mã xác thực.";
  }
  if (/the\s+password\s+field\s+is\s+required/i.test(trimmed)) {
    return "Vui lòng nhập mật khẩu.";
  }
  if (
    /the\s+fullname\s+field\s+is\s+required/i.test(trimmed) ||
    /the\s+name\s+field\s+is\s+required/i.test(trimmed)
  ) {
    return "Vui lòng nhập họ và tên.";
  }
  if (/the\s+jlptlevel\s+field\s+is\s+required/i.test(trimmed)) {
    return "Vui lòng chọn trình độ tiếng Nhật (JLPT) của bạn.";
  }
  if (/the\s+interests?\s+field\s+is\s+required/i.test(trimmed)) {
    return "Vui lòng chọn ít nhất một chủ đề sở thích học tập.";
  }
  if (/the\s+bio\s+field\s+is\s+required/i.test(trimmed)) {
    return "Vui lòng nhập phần giới thiệu bản thân.";
  }
  if (/the\s+avatar(url|key)?\s+field\s+is\s+required/i.test(trimmed)) {
    return "Vui lòng chọn ảnh đại diện.";
  }
  if (/the\s+price\s+field\s+is\s+required/i.test(trimmed)) {
    return "Vui lòng nhập giá tiền.";
  }
  if (/the\s+title\s+field\s+is\s+required/i.test(trimmed)) {
    return "Vui lòng nhập tiêu đề bài học.";
  }
  if (/the\s+contentcategoryid\s+field\s+is\s+required/i.test(trimmed)) {
    return "Vui lòng chọn thể loại nội dung cho video bài học.";
  }
  if (/the\s+mediaassets?\s+field\s+is\s+required/i.test(trimmed)) {
    return "Vui lòng tải lên tệp video hoặc ảnh bìa hợp lệ.";
  }
  if (/the\s+field\s+(\w+)\s+is\s+required/i.test(trimmed)) {
    const match = trimmed.match(/the\s+field\s+(\w+)\s+is\s+required/i);
    return `Trường ${match ? match[1] : "dữ liệu"} không được để trống.`;
  }

  // 3. Lỗi định dạng Email
  if (
    /is\s+not\s+a\s+valid\s+e-?mail\s+address/i.test(trimmed) ||
    /must\s+be\s+a\s+valid\s+email/i.test(trimmed)
  ) {
    return "Định dạng email không hợp lệ.";
  }

  // 4. Lỗi độ dài chuỗi / ký tự
  if (/must\s+be\s+at\s+least\s+(\d+)\s+characters/i.test(trimmed)) {
    const match = trimmed.match(/(\d+)/);
    return `Độ dài tối thiểu phải có ${match ? match[1] : "6"} ký tự.`;
  }
  if (/must\s+be\s+(\d+)\s+characters/i.test(trimmed)) {
    const match = trimmed.match(/(\d+)/);
    return `Yêu cầu nhập đúng ${match ? match[1] : "6"} ký tự.`;
  }

  // 5. Lỗi mật khẩu xác nhận không khớp
  if (
    /passwords?\s+do\s+not\s+match/i.test(trimmed) ||
    /confirmation\s+password\s+does\s+not\s+match/i.test(trimmed)
  ) {
    return "Mật khẩu xác nhận không trùng khớp.";
  }

  return trimmed;
}

/**
 * Trích xuất và chuẩn hóa thông báo lỗi hoàn toàn sang tiếng Việt rõ ràng, thân thiện
 */
export function getApiErrorMessage(
  err: unknown,
  fallbackMessage = "Đã xảy ra lỗi. Vui lòng thử lại!"
): string {
  if (!err) return fallbackMessage;

  // Nếu err là chuỗi text thuần
  if (typeof err === "string" && err.trim()) {
    return translateEnglishValidation(err);
  }

  const response = (
    err as {
      response?: {
        data?: ProblemDetailsResponse | string;
        status?: number;
      };
    }
  )?.response;

  const status = response?.status;
  const data = response?.data;

  // Nếu server trả về chuỗi text thuần
  if (typeof data === "string" && data.trim()) {
    return translateEnglishValidation(data);
  }

  if (typeof data === "object" && data !== null) {
    // 1. Kiểm tra errorCode được backend định nghĩa (ví dụ: AUTH.INVALID_CREDENTIALS, AUTH.EMAIL_ALREADY_VERIFIED)
    const rawErrorCode =
      data.errorCode ||
      (data as any).code ||
      (typeof data.error === "string" ? data.error : undefined);

    if (rawErrorCode && typeof rawErrorCode === "string" && ERROR_CODE_MAP[rawErrorCode]) {
      return ERROR_CODE_MAP[rawErrorCode];
    }

    // 2. Kiểm tra mảng chi tiết validation errors: { errors: { Code: ["The Code field is required."] } }
    if (data.errors && typeof data.errors === "object") {
      const messages: string[] = [];
      for (const field of Object.keys(data.errors)) {
        const fieldErrors = data.errors[field];
        if (Array.isArray(fieldErrors)) {
          fieldErrors.forEach((msg) => {
            if (typeof msg === "string" && msg.trim()) {
              messages.push(translateEnglishValidation(msg));
            }
          });
        } else if (typeof fieldErrors === "string" && fieldErrors.trim()) {
          messages.push(translateEnglishValidation(fieldErrors));
        }
      }

      if (messages.length > 0) {
        return messages.join(" • ");
      }
    }

    // 3. Đọc trường "detail" (và dịch sang tiếng Việt nếu là tiếng Anh)
    if (typeof data.detail === "string" && data.detail.trim()) {
      const detail = data.detail.trim();
      const lower = detail.toLowerCase();

      // Bỏ qua nếu detail là câu tiêu đề generic của ModelState .NET
      if (lower !== "one or more validation errors occurred.") {
        return translateEnglishValidation(detail);
      }
    }

    // 4. Kiểm tra trường "message"
    if (Array.isArray(data.message)) {
      return data.message.map((m) => translateEnglishValidation(String(m))).join(" • ");
    }
    if (typeof data.message === "string" && data.message.trim()) {
      return translateEnglishValidation(data.message);
    }

    // 5. Kiểm tra trường "error"
    if (typeof data.error === "string" && data.error.trim()) {
      return translateEnglishValidation(data.error);
    }

    // 6. Kiểm tra trường "title" (bỏ qua nếu title là từ chung chung như "Validation", "Bad Request", "Conflict")
    if (typeof data.title === "string" && data.title.trim()) {
      const titleLower = data.title.trim().toLowerCase();
      if (!GENERIC_TITLES.has(titleLower)) {
        return translateEnglishValidation(data.title.trim());
      }
    }
  }

  // 7. Xử lý fallback theo mã HTTP Status Code chuẩn tiếng Việt
  if (status === 400) {
    return "Yêu cầu không hợp lệ. Vui lòng kiểm tra lại thông tin nhập liệu (400)!";
  }
  if (status === 401) {
    return "Thông tin xác thực không chính xác hoặc phiên làm việc đã kết thúc (401).";
  }
  if (status === 403) {
    return "Bạn không có quyền thực hiện thao tác này (403).";
  }
  if (status === 404) {
    return "Không tìm thấy dữ liệu yêu cầu trên máy chủ (404).";
  }
  if (status === 409) {
    return "Dữ liệu bị trùng lặp hoặc email/tài khoản này đã được xác thực trước đó (409).";
  }
  if (status === 500) {
    return "Máy chủ đang gặp sự cố nội bộ (500). Vui lòng thử lại sau ít phút!";
  }
  if (status === 502 || status === 503 || status === 504) {
    return "Hệ thống đang bảo trì hoặc tạm thời mất kết nối máy chủ. Vui lòng thử lại sau!";
  }

  // 8. Nếu là lỗi kết nối mạng (Network Error)
  if (err instanceof Error) {
    if (err.message.includes("Network Error")) {
      return "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại đường truyền mạng!";
    }
    if (err.message && !err.message.includes("Request failed with status code")) {
      return translateEnglishValidation(err.message);
    }
  }

  return fallbackMessage;
}

/**
 * Bí danh cho getApiErrorMessage tương thích ngược với các component tải lên video và quản lý bài học
 */
export const parseApiError = getApiErrorMessage;
