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
  "AUTH.EMAIL_NOT_FOUND": "Không tìm thấy tài khoản với email này.",
  "AUTH.ACCOUNT_NOT_FOUND": "Không tìm thấy tài khoản với email này.",
  "AUTH.SAME_PASSWORD": "Mật khẩu mới không được trùng với mật khẩu hiện tại. Vui lòng chọn mật khẩu khác.",
  "AUTH.EMAIL_ALREADY_EXISTS": "Địa chỉ email này đã được sử dụng bởi một tài khoản khác.",
  "AUTH.DUPLICATE_EMAIL": "Địa chỉ email này đã được sử dụng bởi một tài khoản khác.",
  "DuplicateEmail": "Địa chỉ email này đã được sử dụng bởi một tài khoản khác.",
  "AUTH.EMAIL_NOT_VERIFIED": "Email chưa được xác thực. Vui lòng xác thực tài khoản để tiếp tục.",
  "AUTH.USER_NOT_VERIFIED": "Email chưa được xác thực. Vui lòng xác thực tài khoản trước khi khôi phục mật khẩu.",
  "USER.EMAIL_NOT_VERIFIED": "Email chưa được xác thực. Vui lòng xác thực tài khoản trước khi khôi phục mật khẩu.",
  "AUTH.EMAIL_ALREADY_VERIFIED": "Tài khoản này đã được xác thực trước đó. Bạn có thể tiến hành đăng nhập ngay!",
  "AUTH.USER_NO_NEED_TO_VERIFY": "Tài khoản của bạn đã được xác thực trước đó. Bạn có thể tiến hành đăng nhập ngay!",
  "AUTH.VERIFICATION_TOKEN_NOT_FOUND": "Không tìm thấy mã khôi phục. Vui lòng yêu cầu mã mới!",
  "AUTH.OTP_NOT_FOUND": "Không tìm thấy mã khôi phục. Vui lòng yêu cầu mã mới!",
  "AUTH.INVALID_OTP": "Mã khôi phục không chính xác hoặc đã hết hạn. Vui lòng kiểm tra lại!",
  "AUTH.OTP_EXPIRED": "Mã khôi phục đã hết hạn. Vui lòng yêu cầu mã mới!",
  "AUTH.MAX_OTP_ATTEMPTS": "Bạn đã nhập sai mã xác thực quá số lần cho phép. Vui lòng yêu cầu gửi lại mã mới!",
  "AUTH.ACCOUNT_LOCKED": "Tài khoản của bạn đã bị tạm khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.",
  "AUTH.ACCOUNT_INACTIVE": "Tài khoản đã bị tạm khóa hoặc bị cấm.",
  "AUTH.ACCOUNT_SUSPENDED": "Tài khoản đã bị tạm khóa.",
  "AUTH.ACCOUNT_BANNED": "Tài khoản đã bị cấm.",
  "AUTH.ACCOUNT_DISABLED": "Tài khoản của bạn đã bị vô hiệu hóa.",
  "AUTH.UNAUTHORIZED": "Bạn chưa được cấp quyền truy cập hoặc phiên đăng nhập đã hết hạn.",
  "AUTH.TOKEN_EXPIRED": "Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.",
  "AUTH.REFRESH_TOKEN_INVALID": "Phiên làm việc không hợp lệ hoặc đã kết thúc. Vui lòng đăng nhập lại.",
  "AUTH.PASSWORD_TOO_WEAK": "Mật khẩu mới phải có ít nhất 6 ký tự.",
  "AUTH.CURRENT_PASSWORD_INCORRECT": "Mật khẩu hiện tại không chính xác. Vui lòng kiểm tra lại!",

  // Plan & Entitlements
  "PLAN.NOT_FOUND": "Không tìm thấy gói dịch vụ yêu cầu.",
  "PLAN.ALREADY_EXISTS": "Gói dịch vụ này đã tồn tại.",
  "PLAN.CANNOT_DELETE_ACTIVE_SUBSCRIBERS": "Gói này đang có người dùng sử dụng.",
  "PLAN.CANNOT_DELETE_IN_USE": "Gói này đang có người dùng sử dụng.",
  "PLAN.HAS_ACTIVE_SUBSCRIBERS": "Gói này đang có người dùng sử dụng.",
  "PLAN.HAS_SUBSCRIBERS": "Gói này đang có người dùng sử dụng.",
  "PLAN.IN_USE": "Gói này đang có người dùng sử dụng.",
  "ENTITLEMENT.NOT_FOUND": "Không tìm thấy quyền lợi tính năng trong gói.",
  "ENTITLEMENT.ALREADY_EXISTS": "Tính năng này đã được thiết lập quyền lợi trong gói dịch vụ.",
  "FEATURE.NOT_FOUND": "Không tìm thấy tính năng yêu cầu.",
  "FEATURE.ALREADY_EXISTS": "Tính năng này đã tồn tại.",
  "FEATURE.CANNOT_DELETE_IN_USE": "Không thể xóa tính năng đang được áp dụng trong các gói cước.",
  "CONTENT_CATEGORY.IN_USE": "Thể loại này đang được sử dụng, không thể xóa.",
  "CONTENT_CATEGORY.CANNOT_DELETE_IN_USE": "Thể loại này đang được sử dụng, không thể xóa.",
  "CONTENT_CATEGORY.NOT_FOUND": "Không tìm thấy thể loại bài học yêu cầu.",

  // User & Roles
  "USER.NOT_FOUND": "Không tìm thấy tài khoản với email này.",
  "USER.PROFILE_NOT_FOUND": "Không tìm thấy hồ sơ cá nhân của bạn. Vui lòng tạo hồ sơ trước khi cập nhật.",
  "USER.EMAIL_ALREADY_EXISTS": "Địa chỉ email này đã được sử dụng bởi một tài khoản khác.",
  "ROLE.NOT_FOUND": "Không tìm thấy vai trò người dùng tương ứng.",
  "USER.UPDATE_FAILED": "Không thể cập nhật thông tin người dùng.",

  // Profile & Learner
  "PROFILE.NOT_FOUND": "Không tìm thấy hồ sơ người dùng trong hệ thống.",
  "PROFILE.ALREADY_EXISTS": "Hồ sơ của bạn đã được khởi tạo trước đó.",
  "PROFILE.UPDATE_FAILED": "Cập nhật thông tin hồ sơ thất bại. Vui lòng thử lại!",
  "PROFILE.INVALID_DATA": "Dữ liệu hồ sơ học viên không hợp lệ. Vui lòng kiểm tra lại!",
  // SRS & Spaced Repetition System (SAVED_ITEM, SRS, QUIZ_ATTEMPT, FLASHCARD_SESSION, BANK_QUESTION)
  "SAVED_ITEM.DUPLICATE_MEANING": "Từ vựng này đã có trong Sổ tay ôn tập SRS của bạn rồi.",
  "SAVED_ITEM.ALREADY_EXISTS": "Từ vựng này đã được lưu trong Sổ tay ôn tập của bạn rồi.",
  "SAVED_ITEM.CANNOT_ACTIVATE_REVOKED": "Ý nghĩa từ vựng này đã ngừng sử dụng nên không thể lưu hoặc kích hoạt lại.",
  "SAVED_ITEM.KNOWLEDGE_UNIT_INACTIVE": "Từ vựng này hiện đang tạm ẩn nên chưa thể lưu hoặc kích hoạt.",
  "SAVED_ITEM.NOT_FOUND": "Không tìm thấy thẻ từ vựng trong sổ tay của bạn.",
  "SAVED_ITEM.MISSING_TRANSCRIPT_SEGMENT": "Thiếu thông tin câu thoại video gốc (transcriptSegmentId) khi lưu từ vựng.",
  "SAVED_ITEM.TRANSCRIPT_SEGMENT_NOT_FOUND": "Không tìm thấy câu thoại video liên kết với từ vựng này.",
  "SAVED_ITEM.MEANING_NOT_FOUND": "Không tìm thấy thông tin nghĩa từ vựng trên hệ thống.",
  "SAVED_ITEM.INVALID_STATUS": "Trạng thái từ vựng không hợp lệ.",
  "SAVED_ITEM.ALREADY_SUSPENDED": "Từ vựng này đã ở trong mục Lưu trữ (tạm ngưng) rồi.",
  "SAVED_ITEM.NOT_SUSPENDED": "Từ vựng này đang hoạt động, không cần khôi phục.",
  "SAVED_ITEM.OVERDUE_LIMIT_REACHED": "Đang tạm khóa lưu từ mới vì bạn có quá nhiều từ quá hạn chưa ôn. Hãy ôn bớt từ quá hạn để mở khóa lại!",
  "SAVED_ITEM.DAILY_SAVE_LIMIT_REACHED": "Bạn đã đạt giới hạn số từ được lưu trong ngày hôm nay. Vui lòng thử lại vào ngày mai.",
  "SRS.ITEM_NOT_FOUND": "Không tìm thấy thẻ từ vựng với ID đã chỉ định hoặc không thuộc về bạn.",
  "SRS.INVALID_STATUS": "Trạng thái bộ lọc từ vựng không hợp lệ.",
  "SRS.ITEM_NOT_REVIEWABLE": "Từ vựng đang bị tạm dừng hoặc đã xóa, không thể tham gia ôn tập.",
  "SRS.INVALID_ITEM_STATUS_TRANSITION": "Thao tác chuyển đổi trạng thái thẻ từ vựng không hợp lệ.",
  "SRS.ITEM_ALREADY_IGNORED": "Thẻ từ vựng này đã được xóa trước đó.",
  "SRS.NO_DUE_ITEMS": "Hiện tại không có từ vựng nào đến hạn ôn tập để tạo bài kiểm tra.",

  // Bài thi Quiz (QUIZ, QUIZ_ATTEMPT)
  "QUIZ.INACTIVE_KNOWLEDGE_UNIT": "Danh sách chọn có từ vựng đang tạm ẩn hoặc ngừng sử dụng. Vui lòng bỏ chọn các từ này trước khi tạo Quiz.",
  "QUIZ.MAX_ITEMS_EXCEEDED": "Danh sách từ vượt quá giới hạn tối đa cho một phiên Quiz. Vui lòng bỏ bớt từ tự chọn.",
  "QUIZ.OVERDUE_ITEMS_REQUIRED": "Phiên Quiz phải bao gồm đủ các từ quá hạn bắt buộc. Vui lòng quay lại Sổ tay SRS để chọn lại.",
  "QUIZ_ATTEMPT.ACTIVE_ATTEMPT_EXISTS": "Bạn đang có một bài thi đang dở dang chưa hoàn tất. Vui lòng tiếp tục làm bài hoặc hủy bài thi cũ trước khi tạo bài mới.",
  "QUIZ_ATTEMPT.EXPIRED": "Phiên kiểm tra đã hết hạn (24 giờ). Kết quả các câu đã làm được bảo toàn và cập nhật lịch ôn tập.",
  "QUIZ_ATTEMPT.NOT_FOUND": "Không tìm thấy bài thi với mã đã cung cấp.",
  "QUIZ_ATTEMPT.ATTEMPT_NOT_COMPLETED": "Bài thi trước chưa được nộp hoàn thành, không thể xem kết quả hoặc thi lại.",
  "QUIZ_ATTEMPT.ALREADY_SUBMITTED": "Bài thi này đã được nộp chấm điểm trước đó.",
  "QUIZ_ATTEMPT.ALREADY_CANCELLED": "Bài thi này đã được hủy trước đó.",
  "QUIZ_ATTEMPT.EMPTY_ITEMS": "Vui lòng chọn ít nhất một từ vựng để bắt đầu bài kiểm tra.",
  "QUIZ_ATTEMPT.INVALID_ANSWERS": "Danh sách câu trả lời nộp lên không hợp lệ hoặc bị thiếu.",

  // Phiên học Thẻ ghi nhớ Flashcard (FLASHCARD_SESSION)
  "FLASHCARD_SESSION.ACTIVE_SESSION_EXISTS": "Bạn đang có một phiên học Flashcard dở dang trong vòng 24 giờ. Vui lòng tiếp tục hoặc hủy phiên cũ trước khi bắt đầu phiên mới.",
  "FLASHCARD_SESSION.NOT_FOUND": "Không tìm thấy phiên học Flashcard với mã đã cung cấp.",
  "FLASHCARD_SESSION.EXPIRED": "Phiên học Flashcard đã hết hạn (24 giờ). Kết quả các thẻ đã học được bảo toàn và cập nhật lịch ôn tập.",
  "FLASHCARD_SESSION.INCOMPLETE_RATINGS": "Bạn chưa đánh giá đầy đủ tất cả các thẻ từ vựng trong phiên học (Quên / Khó / Dễ). Vui lòng đánh giá đủ 100% số thẻ trước khi nộp!",
  "FLASHCARD_SESSION.ALREADY_COMPLETED": "Phiên học Flashcard này đã được nộp hoàn tất trước đó.",
  "FLASHCARD_SESSION.ALREADY_CANCELLED": "Phiên học Flashcard này đã được hủy trước đó.",
  "FLASHCARD_SESSION.NOT_IN_PROGRESS": "Phiên học Flashcard không còn ở trạng thái đang diễn ra.",
  "FLASHCARD_SESSION.SESSION_NOT_IN_PROGRESS": "Phiên học Flashcard không còn ở trạng thái đang diễn ra.",
  "FLASHCARD_SESSION.INVALID_RATING": "Mức đánh giá thẻ không hợp lệ (chỉ chấp nhận Forgot, Hard hoặc Easy).",
  "FLASHCARD_SESSION.EMPTY_ITEMS": "Vui lòng chọn ít nhất một từ vựng để khởi tạo phiên học Flashcard.",
  "FLASHCARD_SESSION.INACTIVE_KNOWLEDGE_UNIT": "Danh sách chọn có từ vựng đang tạm ẩn hoặc ngừng sử dụng. Vui lòng bỏ chọn hoặc xóa các từ này trước khi học Flashcard.",
  "FLASHCARD_SESSION.NO_DUE_ITEMS": "Hiện tại không có từ vựng nào đến hạn để tạo phiên học Flashcard.",
  "FLASHCARD_SESSION.MAX_ITEMS_EXCEEDED": "Danh sách từ vượt quá giới hạn tối đa cho một phiên Flashcard. Vui lòng bỏ bớt từ tự chọn.",
  "FLASHCARD_SESSION.OVERDUE_ITEMS_REQUIRED": "Phiên Flashcard phải bao gồm đủ các từ quá hạn bắt buộc. Vui lòng quay lại Sổ tay SRS để chọn lại.",

  // Ngân hàng Đề thi & Tri thức (BANK_QUESTION, KNOWLEDGE_UNIT)
  "KNOWLEDGE_UNIT.CANNOT_ACTIVATE_WITHOUT_QUESTIONS": "Không thể kích hoạt từ vựng vì còn tầng ý nghĩa đang hoạt động chưa có câu hỏi (Published & Active).",
  "BANK_QUESTION.CANNOT_DELETE_LAST_QUESTION": "Không thể xóa câu hỏi cuối cùng của tầng ý nghĩa này khi từ vựng đang hoạt động.",
  "BANK_QUESTION.NOT_FOUND": "Không tìm thấy câu hỏi trong ngân hàng đề thi.",
  "BANK_QUESTION.ALREADY_EXISTS": "Câu hỏi này đã tồn tại trong ngân hàng đề thi.",
  "BANK_QUESTION.CHOICE_NOT_FOUND": "Không tìm thấy phương án lựa chọn (Choice ID) tương ứng trong danh sách đáp án của câu hỏi.",
  "BANK_QUESTION.INVALID_DIFFICULTY": "Độ khó của câu hỏi không hợp lệ (chỉ chấp nhận Easy, Medium hoặc Hard).",
  "BANK_QUESTION.INVALID_CHOICES": "Danh sách các lựa chọn đáp án không hợp lệ.",
  "BANK_QUESTION.INVALID_CORRECT_CHOICE": "Đáp án đúng phải nằm trong danh sách các lựa chọn đã khai báo.",
  "BANK_QUESTION.MEANING_NOT_FOUND": "Không tìm thấy nghĩa từ vựng liên kết với câu hỏi ngân hàng.",
  "BANK_QUESTION.QUESTION_TYPE_NOT_FOUND": "Không tìm thấy loại câu hỏi tương ứng.",


  // Payments & Subscriptions
  "PAYMENT.FAILED": "Giao dịch thanh toán không thành công. Vui lòng thử lại!",
  "PAYMENT.ORDER_NOT_FOUND": "Không tìm thấy thông tin đơn hàng.",
  "SUBSCRIPTION.ALREADY_ACTIVE": "Bạn hiện đang có một gói dịch vụ đang hoạt động.",
  "AI.SUBSCRIPTION_REQUIRED": "Bạn chưa có gói đăng ký phù hợp để sử dụng Trợ lý AI. Vui lòng đăng ký gói để tiếp tục.",
  "AI.ACCESS_DENIED": "Bạn chưa có quyền sử dụng Trợ lý AI. Vui lòng kiểm tra gói đăng ký của mình.",
  "SUBSCRIPTION.REQUIRED": "Bạn chưa có gói đăng ký phù hợp để sử dụng Trợ lý AI. Vui lòng đăng ký gói để tiếp tục.",
  "SUBSCRIPTION.NOT_ACTIVE": "Gói đăng ký của bạn chưa được kích hoạt hoặc đã hết hạn.",

  // Video & Series Management
  "VIDEO.NOT_FOUND": "Không tìm thấy video bài học yêu cầu.",
  "VIDEO.ALREADY_EXISTS": "Video bài học này đã tồn tại trong hệ thống.",
  "VIDEO.UPLOAD_FAILED": "Tải video lên hệ thống thất bại. Vui lòng thử lại!",
  "VIDEO.UPDATE_FAILED": "Cập nhật thông tin video thất bại. Vui lòng thử lại!",
  "VIDEO.DELETE_FAILED": "Xóa video thất bại. Vui lòng thử lại!",
  "VIDEO.INVALID_DATA": "Dữ liệu video bài học không hợp lệ. Vui lòng kiểm tra lại!",
  "SERIES.NOT_FOUND": "Không tìm thấy series yêu cầu.",
  "CATEGORY.NOT_FOUND": "Không tìm thấy thể loại nội dung yêu cầu.",

  // Luyện tập Shadowing (Material, Session, Member, Invitation, Attempt)
  "SHADOWING_MATERIAL.NOT_FOUND": "Không tìm thấy phân đoạn luyện tập yêu cầu.",
  "SHADOWING_MATERIAL.NOT_READY": "Phân đoạn video vẫn đang được xử lý âm thanh. Vui lòng chờ đến khi chuyển sang trạng thái Sẵn sàng.",
  "SHADOWING_MATERIAL.IN_USE": "Không thể xóa phân đoạn vì đang được sử dụng trong một phòng luyện tập.",
  "SHADOWING_MATERIAL_HAS_SESSIONS": "Phân đoạn này đã được thiết lập trong phòng luyện nói, không thể xóa.",
  "SHADOWING_MATERIAL_RANGE_EXISTS": "Phân đoạn này đã tồn tại.",
  "SHADOWING_MATERIAL.INVALID_RANGE": "Phạm vi câu thoại được chọn không hợp lệ. Câu bắt đầu phải đứng trước câu kết thúc.",
  "SHADOWING_MATERIAL.INSUFFICIENT_ROLES": "Cần chọn ít nhất 2 nhân vật tham gia đối thoại để tạo phân đoạn.",
  "SHADOWING_SESSION.NOT_FOUND": "Không tìm thấy phòng luyện tập Shadowing yêu cầu.",
  "SHADOWING_SESSION.FULL": "Phòng luyện tập đã đủ số lượng thành viên theo số vai diễn.",
  "SHADOWING_SESSION.ALREADY_JOINED": "Bạn đã là thành viên của phòng luyện tập này rồi.",
  "SHADOWING_SESSION.NOT_JOINED": "Bạn chưa tham gia phòng luyện tập này.",
  "SHADOWING_SESSION.INVALID_STATUS": "Trạng thái hiện tại của phòng không cho phép thực hiện thao tác này.",
  "SHADOWING_SESSION.ALREADY_STARTED": "Buổi luyện tập đã bắt đầu hoặc đã kết thúc, không thể thay đổi lúc này.",
  "SHADOWING_SESSION.CANCELLED": "Phòng luyện tập này đã bị hủy trước đó.",
  "SHADOWING_SESSION.COMPLETED": "Buổi luyện tập đã hoàn thành.",
  "SHADOWING_SESSION.SCHEDULED_TIME_IN_PAST": "Thời gian bắt đầu dự kiến phải nằm ở tương lai.",
  "SHADOWING_SESSION.ROLE_ALREADY_TAKEN": "Vai diễn này đã có thành viên khác chọn. Vui lòng chọn vai khác.",
  "SHADOWING_SESSION.HOST_CANNOT_LEAVE": "Chủ phòng không thể rời phòng trực tiếp. Hãy hủy phòng hoặc xóa phòng nếu muốn kết thúc.",
  "SHADOWING_SESSION.HOST_ONLY": "Chỉ chủ phòng mới có quyền thực hiện thao tác này.",
  "SHADOWING_INVITATION.NOT_FOUND": "Không tìm thấy lời mời tham gia phòng luyện tập.",
  "SHADOWING_INVITATION.EXPIRED": "Lời mời tham gia phòng này đã hết hạn.",
  "SHADOWING_INVITATION.ALREADY_RESPONDED": "Lời mời này đã được phản hồi trước đó.",
  "SHADOWING_SESSION_INVITATION_NOT_PENDING": "Lời mời này không còn ở trạng thái Chờ (đã được phản hồi hoặc hết hạn).",
  "SHADOWING_ATTEMPT.NOT_FOUND": "Không tìm thấy lượt luyện tập hiện tại.",
  "SHADOWING_ATTEMPT.NOT_YOUR_TURN": "Hiện chưa đến lượt đọc câu thoại của bạn.",

  // Báo cáo sự cố & Kiểm định nội dung (ISSUE_DETAIL, REPORT, ISSUE_CATEGORY)
  "ISSUE_DETAIL.NOT_FOUND": "Không tìm thấy phản ánh sự cố yêu cầu.",
  "ISSUE_DETAIL.INVALID_USER_ID": "Thông tin người gửi báo cáo không hợp lệ.",
  "ISSUE_DETAIL.INVALID_TARGET_ID": "Mã định danh nội dung cần báo cáo không hợp lệ.",
  "ISSUE_DETAIL.EMPTY_CATEGORY": "Vui lòng chọn loại lỗi cần báo cáo.",
  "ISSUE_DETAIL.ALREADY_REPORTED": "Bạn đã báo cáo lỗi này rồi và báo cáo đang chờ xử lý.",
  "ISSUE_DETAIL.CANNOT_DELETE_UNDER_REVIEW": "Không thể rút lại báo cáo đang được thẩm định hoặc đã đóng.",
  "ISSUE_DETAIL.INVALID_CHAR_RANGE": "Khoảng ký tự từ mới (OOV) được chọn không hợp lệ. Vui lòng chọn lại.",
  "ISSUE_DETAIL.SHADOWING_ATTEMPT_NOT_ASSESSED": "Chỉ lượt Shadowing đã được chấm điểm mới có thể gửi yêu cầu Curator đánh giá lại.",
  "ISSUE_DETAIL.SHADOWING_ALREADY_REEVALUATED": "Lượt Shadowing này đã được Curator đánh giá lại trước đó.",
  "ISSUE_DETAIL.SHADOWING_NO_ASSESSED_LINES": "Không thể yêu cầu đánh giá lại vì lượt Shadowing này không có câu thoại nào đã thu âm.",
  "ISSUE_DETAIL.SHADOWING_REEVALUATION_REQUEST_LIMIT_REACHED": "Bạn đã gửi yêu cầu Curator đánh giá lại cho lượt Shadowing này rồi.",
  "ISSUE_CATEGORY.NOT_FOUND": "Không tìm thấy nhóm theo dõi báo cáo tương ứng.",
  "ISSUE_CATEGORY.INVALID_TARGET_ID": "Mã định danh mục tiêu báo cáo không hợp lệ.",
  "ISSUE_CATEGORY.EMPTY_CATEGORY": "Loại báo cáo không được để trống.",
  "ISSUE_CATEGORY.INVALID_CHAR_RANGE": "Khoảng ký tự từ mới (OOV) không hợp lệ.",
  "REPORT.NOT_FOUND": "Không tìm thấy vé báo cáo yêu cầu.",
  "REPORT.INVALID_TARGET_ID": "Mã đối tượng báo cáo không hợp lệ.",
  "REPORT.TARGET_NOT_FOUND": "Không tìm thấy nội dung tương ứng để báo cáo.",
  "REPORT.EMPTY_CATEGORY": "Loại lỗi báo cáo không được để trống.",
  "REPORT.INVALID_STATUS_TRANSITION": "Chuyển đổi trạng thái vé báo cáo không hợp lệ.",
  "REPORT.ALREADY_RESOLVED": "Vé báo cáo này đã được đánh dấu khắc phục trước đó.",
  "REPORT.ALREADY_DISMISSED": "Vé báo cáo này đã bị bác bỏ trước đó.",
  "REPORT.EMPTY_CURATOR_NOTES": "Vui lòng nhập ghi chú giải trình của Curator trước khi hoàn tất.",
  "REPORT.INVALID_CHAR_RANGE": "Khoảng ký tự từ mới (OOV) không hợp lệ.",
  "REPORT.SHADOWING_REEVALUATION_REQUIRED": "Cần gửi bản đánh giá lại (CuratorReevaluation) trên Trang chấm lại Shadowing trước khi hoàn tất vé này.",
  "REPORT.SHADOWING_ALREADY_REEVALUATED_CANNOT_DISMISS": "Lượt đọc này đã có kết quả thẩm định lại của Curator nên không thể bác bỏ báo cáo. Vui lòng chọn hoàn tất.",
  "REPORT.WRONG_SPEAKER_ALREADY_UPDATED_CANNOT_DISMISS": "Nhân vật của câu thoại này đã được chỉnh sửa nên không thể bác bỏ báo cáo. Vui lòng chọn Tiếp thu & Đã sửa lỗi.",
  "REPORT.BANK_QUESTION_ALREADY_UPDATED_CANNOT_DISMISS": "Nội dung câu hỏi đã được chỉnh sửa hoặc lưu trữ so với lúc báo cáo nên không thể bác bỏ. Vui lòng chọn Tiếp thu & Đã sửa lỗi.",
  "REPORT.TRANSCRIPT_SEGMENT_ALREADY_UPDATED_CANNOT_DISMISS": "Nội dung câu thoại/phụ đề đã được chỉnh sửa so với lúc báo cáo nên không thể bác bỏ. Vui lòng chọn Tiếp thu & Đã sửa lỗi.",
  "REPORT.LEARNING_UNIT_ALREADY_UPDATED_CANNOT_DISMISS": "Đơn vị từ vựng này đã được chỉnh sửa so với lúc báo cáo nên không thể bác bỏ. Vui lòng chọn Tiếp thu & Đã sửa lỗi.",
};

// 2. Bảng dịch các câu thông báo detail tiếng Anh chuẩn từ Backend sang tiếng Việt
// (Không cần thêm dấu chấm "." ở cuối vì hệ thống sẽ tự động chuẩn hóa trước khi tra cứu)
const DETAIL_TRANSLATIONS: Record<string, string> = {
  // Hồ sơ học viên (Endpoint POST/PUT /api/profile)
  "a user with this email address already exists": "Địa chỉ email này đã được sử dụng bởi một tài khoản khác.",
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
  "email not found": "Không tìm thấy tài khoản với email này.",
  "account not found": "Không tìm thấy tài khoản với email này.",
  "no account found with this email": "Không tìm thấy tài khoản với email này.",
  "email already exists": "Địa chỉ email này đã được sử dụng bởi một tài khoản khác.",
  "email is already taken": "Địa chỉ email này đã được sử dụng bởi một tài khoản khác.",
  "email already registered": "Địa chỉ email này đã được sử dụng bởi một tài khoản khác.",
  "email is already in use": "Địa chỉ email này đã được sử dụng bởi một tài khoản khác.",
  "email is already verified": "Email này đã được xác thực trước đó. Bạn có thể tiến hành đăng nhập!",
  "email is already confirmed": "Email này đã được xác thực trước đó. Bạn có thể tiến hành đăng nhập!",
  "user is already verified": "Tài khoản này đã được xác thực trước đó.",
  "user is already confirmed": "Tài khoản này đã được xác thực trước đó.",
  "email is not verified": "Email chưa được xác thực. Vui lòng xác thực tài khoản để tiếp tục.",
  "email has not been verified": "Email chưa được xác thực. Vui lòng xác thực tài khoản trước khi khôi phục mật khẩu.",
  "user email is not verified": "Email chưa được xác thực. Vui lòng xác thực tài khoản trước khi khôi phục mật khẩu.",
  "user has not verified email": "Email chưa được xác thực. Vui lòng xác thực tài khoản trước khi khôi phục mật khẩu.",
  "email not confirmed": "Vui lòng xác nhận email trước khi đăng nhập.",
  "account is locked": "Tài khoản đã bị tạm khóa.",
  "account is disabled": "Tài khoản đã bị vô hiệu hóa.",
  "your account is inactive or has been banned": "Tài khoản đã bị tạm khóa hoặc bị cấm.",
  "account is inactive or has been banned": "Tài khoản đã bị tạm khóa hoặc bị cấm.",
  "your account is inactive": "Tài khoản đã bị tạm khóa.",
  "account is inactive": "Tài khoản đã bị tạm khóa.",
  "your account is suspended": "Tài khoản đã bị tạm khóa.",
  "account is suspended": "Tài khoản đã bị tạm khóa.",
  "your account has been banned": "Tài khoản đã bị cấm.",
  "account has been banned": "Tài khoản đã bị cấm.",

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
  "cannot delete category that is currently in use": "Thể loại này đang được sử dụng, không thể xóa.",
  "cannot delete category that is currently in use (has related content)": "Thể loại này đang được sử dụng, không thể xóa.",
  "a feature with this code already exists": "Tính năng này đã tồn tại.",
  "a feature with this name already exists": "Tính năng này đã tồn tại.",
  "feature already exists": "Tính năng này đã tồn tại.",
  "a plan with this code already exists": "Gói dịch vụ này đã tồn tại.",
  "a plan with this name already exists": "Gói dịch vụ này đã tồn tại.",
  "plan with this code already exists": "Gói dịch vụ này đã tồn tại.",
  "plan already exists": "Gói dịch vụ này đã tồn tại.",
  "a subscription plan with this code already exists": "Gói dịch vụ này đã tồn tại.",
  "cannot delete plan with active subscribers": "Gói này đang có người dùng sử dụng.",
  "cannot delete plan with active subscriptions": "Gói này đang có người dùng sử dụng.",
  "cannot delete a plan with active subscribers": "Gói này đang có người dùng sử dụng.",
  "cannot delete a plan with active subscriptions": "Gói này đang có người dùng sử dụng.",
  "plan has active subscribers": "Gói này đang có người dùng sử dụng.",
  "plan has active subscriptions": "Gói này đang có người dùng sử dụng.",
  "plan is currently in use": "Gói này đang có người dùng sử dụng.",

  // Quyền hạn & Lỗi hệ thống
  "unauthorized": "Bạn không có quyền thực hiện thao tác này.",
  "forbidden": "Truy cập bị từ chối.",
  "access denied": "Bạn không có quyền truy cập chức năng này.",
  "conflict": "Dữ liệu bị xung đột hoặc đã tồn tại trên hệ thống.",
  "an unexpected error occurred": "Hệ thống gặp sự cố bất ngờ. Vui lòng thử lại sau!",
  "internal server error": "Máy chủ đang gặp sự cố nội bộ. Vui lòng thử lại sau!",
  "object reference not set to an instance of an object": "Lỗi xử lý dữ liệu từ máy chủ. Vui lòng liên hệ quản trị viên!",

  // SRS, Quiz & Flashcard Session (thông báo tiếng Anh từ Backend)
  "saved item already exists": "Từ vựng này đã được lưu trong Sổ tay ôn tập của bạn rồi.",
  "item already exists": "Từ vựng này đã được lưu trong Sổ tay ôn tập của bạn rồi.",
  "saved item not found": "Không tìm thấy thẻ từ vựng trong sổ tay của bạn.",
  "active quiz attempt already exists": "Bạn đang có một bài thi dở dang chưa hoàn tất. Vui lòng tiếp tục hoặc hủy bài thi cũ trước khi tạo bài mới.",
  "active flashcard session already exists": "Bạn đang có một phiên học Flashcard dở dang. Vui lòng tiếp tục hoặc hủy phiên cũ trước khi tạo phiên mới.",
  "quiz attempt has expired": "Phiên kiểm tra đã hết hạn (24 giờ). Kết quả các câu đã làm được bảo toàn và cập nhật lịch ôn tập.",
  "flashcard session has expired": "Phiên học Flashcard đã hết hạn (24 giờ). Kết quả các thẻ đã học được bảo toàn và cập nhật lịch ôn tập.",
  "flashcard session is not in progress": "Phiên học Flashcard không còn ở trạng thái đang diễn ra hoặc đã kết thúc.",
  "flashcard session not found": "Không tìm thấy phiên học Flashcard yêu cầu.",
  "quiz attempt not found": "Không tìm thấy bài kiểm tra yêu cầu.",
  "no mistakes to retry": "Chúc mừng! Bạn đã trả lời đúng 100%, không có câu sai nào để thi lại.",
  "no due items found": "Hiện tại không có từ vựng nào đến hạn ôn tập.",

  // Luyện tập Shadowing (thông báo tiếng Anh từ Backend)
  "shadowing session not found": "Không tìm thấy phòng luyện tập Shadowing yêu cầu.",
  "shadowing material not found": "Không tìm thấy phân đoạn luyện tập yêu cầu.",
  "material is not ready": "Phân đoạn video vẫn đang được xử lý âm thanh. Vui lòng chờ trạng thái Sẵn sàng.",
  "material is in use": "Không thể xóa phân đoạn vì đang được sử dụng trong một phòng luyện tập.",
  "the material already has sessions": "Phân đoạn này đã được thiết lập trong phòng luyện nói, không thể xóa.",
  "a material with the same start and end segment already exists": "Phân đoạn này đã tồn tại.",
  "session is full": "Phòng luyện tập đã đủ số lượng thành viên tối đa.",
  "role is already taken": "Vai diễn này đã được thành viên khác chọn. Vui lòng chọn vai khác.",
  "already a member": "Bạn đã là thành viên của phòng luyện tập này rồi.",
  "already joined": "Bạn đã tham gia phòng luyện tập này rồi.",
  "not a member": "Bạn chưa tham gia phòng luyện tập này.",
  "only host can perform this action": "Chỉ chủ phòng mới có quyền thực hiện thao tác này.",
  "host cannot leave session": "Chủ phòng không thể rời phòng trực tiếp. Hãy hủy hoặc xóa phòng nếu muốn kết thúc.",
  "session is not scheduled": "Phòng luyện tập không còn ở trạng thái Sắp diễn ra.",
  "session has already started": "Buổi luyện tập đã bắt đầu, không thể thực hiện thao tác này.",
  "session has already been cancelled": "Phòng luyện tập này đã bị hủy trước đó.",
  "session is already completed": "Buổi luyện tập đã kết thúc trước đó.",
  "scheduled start time must be in the future": "Thời gian bắt đầu dự kiến phải lớn hơn thời điểm hiện tại.",
  "invitation not found": "Không tìm thấy lời mời tham gia phòng.",
  "invitation has expired": "Lời mời tham gia phòng đã hết hạn.",
  "invitation already responded": "Bạn đã phản hồi lời mời này trước đó.",
  "you already host a session that is not completed yet. finish it before creating a new one":
    "Bạn đang làm chủ một phòng luyện tập chưa hoàn thành. Vui lòng hoàn thành hoặc hủy phòng đó trước khi tạo phòng mới.",

  // Báo cáo sự cố & Kiểm định nội dung (thông báo tiếng Anh từ Backend)
  "you have already reported an issue for this item that is currently pending review":
    "Bạn đã báo cáo lỗi này rồi và báo cáo đang chờ xử lý.",
  "cannot delete an issue report that is already under review or has been resolved":
    "Không thể rút lại báo cáo đang được thẩm định hoặc đã đóng.",
  "you have already submitted a curator re-evaluation request for this shadowing attempt":
    "Bạn đã gửi yêu cầu Curator đánh giá lại cho lượt Shadowing này rồi.",
  "this shadowing attempt has already been re-evaluated by a curator":
    "Lượt Shadowing này đã được Curator đánh giá lại trước đó.",
  "only assessed shadowing attempts can be requested for curator re-evaluation":
    "Chỉ lượt Shadowing đã được chấm điểm mới có thể gửi yêu cầu Curator đánh giá lại.",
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

  // Bảo vệ phòng trường hợp thông báo lỗi thô của Axios lọt vào
  const axiosCodeMatch = trimmed.match(/request failed with status code\s+(\d+)/i);
  if (axiosCodeMatch) {
    const code = Number(axiosCodeMatch[1]);
    if (code === 400) return "Thông tin yêu cầu chưa hợp lệ. Vui lòng kiểm tra lại dữ liệu đã nhập!";
    if (code === 401) return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
    if (code === 403) return "Bạn không có quyền thực hiện thao tác này.";
    if (code === 404) return "Không tìm thấy dữ liệu yêu cầu hoặc nội dung đã bị xóa.";
    if (code === 409) return "Thao tác không thể hoàn tất do xung đột trạng thái hoặc dữ liệu đã tồn tại. Vui lòng làm mới và thử lại!";
    if (code >= 500) return "Hệ thống đang gặp sự cố xử lý tạm thời. Vui lòng thử lại sau ít phút!";
    return "Không thể hoàn tất yêu cầu. Vui lòng thử lại!";
  }

  // 1. Lỗi liên quan đến xác thực Email / OTP (Endpoint verify)
  if (
    /not\s+(yet\s+)?(been\s+)?verified/i.test(trimmed) ||
    /has\s+not\s+verified\s+email/i.test(trimmed) ||
    /not\s+verified\s+email/i.test(trimmed)
  ) {
    return "Tài khoản của bạn chưa được xác thực email. Vui lòng xác thực tài khoản để tiếp tục.";
  }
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

  // 1b. Lỗi tài khoản bị tạm khóa hoặc bị cấm
  if (
    /(your\s+)?account\s+(is\s+)?(inactive|suspended|locked|disabled).*banned/i.test(trimmed) ||
    /inactive\s+or\s+(has\s+been\s+)?banned/i.test(trimmed)
  ) {
    return "Tài khoản đã bị tạm khóa hoặc bị cấm.";
  }
  if (/(your\s+)?account\s+(has\s+been\s+|is\s+)?banned/i.test(trimmed)) {
    return "Tài khoản đã bị cấm.";
  }
  if (/(your\s+)?account\s+(is\s+)?(inactive|suspended|locked)/i.test(trimmed)) {
    return "Tài khoản đã bị tạm khóa.";
  }

  // 1c. Lỗi trùng tính năng (Feature) & gói dịch vụ (Plan)
  if (/feature\s+(with\s+this\s+\w+\s+)?already\s+exists/i.test(trimmed)) {
    return "Tính năng này đã tồn tại.";
  }
  if (/(subscription\s+)?plan\s+(with\s+this\s+\w+\s+)?already\s+exists/i.test(trimmed)) {
    return "Gói dịch vụ này đã tồn tại.";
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
  if (/transcriptsegmentid.*required/i.test(trimmed)) {
    return "Thiếu mã phân đoạn câu thoại video (transcriptSegmentId) để lưu ngữ cảnh từ vựng.";
  }
  if (/meaningid.*required/i.test(trimmed)) {
    return "Thiếu mã nghĩa từ vựng (meaningId) khi lưu vào Sổ tay.";
  }
  if (/itemids.*required/i.test(trimmed)) {
    return "Vui lòng chọn ít nhất một thẻ từ vựng để bắt đầu phiên học.";
  }
  if (/ratings.*required/i.test(trimmed)) {
    return "Vui lòng đánh giá mức độ nhớ của thẻ trước khi nộp kết quả.";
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

  // 6. Các lỗi nghiệp vụ Shadowing tiếng Anh thường gặp
  if (
    /already\s+(host|have|in).*session.*not\s+completed|finish\s+it\s+before\s+creating/i.test(
      trimmed
    )
  ) {
    return "Bạn đang làm chủ một phòng luyện tập chưa hoàn thành. Vui lòng hoàn thành hoặc hủy phòng đó trước khi tạo phòng mới.";
  }
  if (/already\s+(host|participat|in)\s+an?\s+active\s+session/i.test(trimmed)) {
    return "Bạn đang có một phòng luyện tập khác chưa kết thúc. Vui lòng hoàn thành hoặc rời phòng đó trước.";
  }
  if (/role.*already\s+(taken|assigned|occupied|chosen)/i.test(trimmed)) {
    return "Vai diễn này đã có thành viên khác chọn. Vui lòng chọn vai khác.";
  }
  if (
    /all\s+roles\s+must\s+be\s+(assigned|selected|chosen)|not\s+all\s+members.*role/i.test(
      trimmed
    )
  ) {
    return "Tất cả thành viên phải chọn vai diễn trước khi bắt đầu buổi luyện tập.";
  }
  if (/(session|room).*full|maximum.*members|max.*participants/i.test(trimmed)) {
    return "Phòng luyện tập đã đủ số lượng thành viên tối đa.";
  }
  if (/already.*(joined|member)/i.test(trimmed)) {
    return "Bạn đã là thành viên của phòng luyện tập này rồi.";
  }
  if (/not\s+(a\s+)?member/i.test(trimmed)) {
    return "Bạn chưa phải là thành viên của phòng luyện tập này.";
  }
  if (/material.*in\s+use|used\s+by\s+.*session/i.test(trimmed)) {
    return "Không thể xóa phân đoạn vì đang được sử dụng trong phòng luyện tập.";
  }
  if (/material.*not\s+ready|processing/i.test(trimmed)) {
    return "Phân đoạn video đang được xử lý âm thanh. Vui lòng đợi đến khi trạng thái Sẵn sàng.";
  }
  if (/scheduled.*future|start.*time.*past|must\s+be\s+in\s+the\s+future/i.test(trimmed)) {
    return "Thời gian bắt đầu dự kiến phải lớn hơn thời điểm hiện tại.";
  }
  if (/host.*cannot\s+leave/i.test(trimmed)) {
    return "Chủ phòng không thể rời phòng trực tiếp. Vui lòng hủy hoặc xóa phòng nếu cần.";
  }
  if (/only.*host/i.test(trimmed)) {
    return "Chỉ chủ phòng mới có quyền thực hiện thao tác này.";
  }
  if (/cannot\s+invite\s+yourself/i.test(trimmed)) {
    return "Bạn không thể tự gửi lời mời cho chính mình.";
  }
  if (/already\s+invited/i.test(trimmed)) {
    return "Người học này đã được gửi lời mời trước đó.";
  }
  if (/invitation.*expired/i.test(trimmed)) {
    return "Lời mời tham gia phòng đã hết hạn.";
  }
  if (/invitation.*(already|responded|accepted|declined)/i.test(trimmed)) {
    return "Lời mời tham gia phòng này đã được xử lý trước đó.";
  }
  if (/not\s+your\s+turn/i.test(trimmed)) {
    return "Hiện chưa đến lượt đọc câu thoại của bạn.";
  }
  if (
    /cannot\s+delete.*(plan|subscription)|plan.*(active\s+subscri|in\s+use|has\s+subscri|currently\s+used)/i.test(
      trimmed
    )
  ) {
    return "Gói này đang có người dùng sử dụng.";
  }
  if (/cannot\s+(start|cancel|delete|join|leave|invite)/i.test(trimmed)) {
    return "Trạng thái hiện tại của phòng không cho phép thực hiện thao tác này.";
  }
  if (/invalid\s+(guid|uuid|id|format)/i.test(trimmed) || /not\s+a\s+valid\s+(guid|uuid)/i.test(trimmed)) {
    return "Mã định danh không hợp lệ. Vui lòng kiểm tra lại định dạng.";
  }

  // Kiểm tra lỗi trùng Email (từ Backend Identity, Unique Index DB hoặc RFC 7807)
  if (
    /email.*already\s+(taken|exists|registered|in\s+use)/i.test(trimmed) ||
    /already\s+(taken|exists|registered).*(email|account)/i.test(trimmed) ||
    /duplicate\s+(key|email)/i.test(trimmed) ||
    /ix_users_email/i.test(trimmed) ||
    /user\s+with\s+(this\s+)?email.*already\s+exists/i.test(trimmed)
  ) {
    return "Địa chỉ email này đã được sử dụng bởi một tài khoản khác.";
  }

  // 7. Lỗi mã xác thực OTP / Email Verification
  if (
    /verification\s+code\s+(not\s+found|invalid|expired|incorrect)/i.test(trimmed) ||
    /invalid\s+verification\s+code/i.test(trimmed) ||
    /verification\s+token\s+not\s+found/i.test(trimmed) ||
    /the\s+verification\s+code\s+not\s+found/i.test(trimmed) ||
    /otp\s+(not\s+found|invalid|expired|incorrect)/i.test(trimmed) ||
    /code\s+not\s+found/i.test(trimmed)
  ) {
    return "Mã xác thực không chính xác hoặc đã hết hạn. Vui lòng kiểm tra lại!";
  }

  // 8. Tài khoản đã xác thực rồi, không cần xác thực nữa
  if (
    /no\s+need\s+to\s+verify/i.test(trimmed) ||
    /already\s+verified/i.test(trimmed) ||
    /user.*already.*verified/i.test(trimmed)
  ) {
    return "Tài khoản của bạn đã được xác thực trước đó. Bạn có thể tiến hành đăng nhập ngay!";
  }

  // 9. Không tìm thấy tài khoản người dùng
  if (
    /user\s+with\s+the\s+specified\s+identifier\s+was\s+not\s+found/i.test(trimmed) ||
    /user\s+not\s+found/i.test(trimmed)
  ) {
    return "Tài khoản email này chưa được đăng ký trong hệ thống. Vui lòng kiểm tra lại hoặc đăng ký mới!";
  }

  // Bảo vệ cuối cùng: nếu backend trả về câu tiếng Anh chưa nằm trong bảng dịch (không có dấu tiếng Việt)
  const hasVietnameseDiacritics =
    /[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/i.test(
      trimmed
    );
  if (
    !hasVietnameseDiacritics &&
    /\b(you|already|cannot|must|should|failed|unable|finish|creating|before|session|material|member|invitation|role|not\s+allowed|not\s+found)\b/i.test(
      trimmed
    )
  ) {
    return "Thao tác chưa thể thực hiện do điều kiện hoặc trạng thái hiện tại không hợp lệ. Vui lòng kiểm tra lại và thử lại.";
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

    const rawDetailText =
      typeof data.detail === "string" && data.detail.trim()
        ? data.detail
        : typeof data.message === "string" && data.message.trim()
        ? data.message
        : "";

    if (rawErrorCode === "SAVED_ITEM.OVERDUE_LIMIT_REACHED" && rawDetailText) {
      const match = rawDetailText.match(/have\s+(\d+)\s+overdue items\s*\(limit:\s*(\d+)\)/i);
      if (match) {
        return `Đang tạm khóa lưu từ mới vì bạn có ${match[1]}/${match[2]} từ quá hạn chưa ôn. Hãy ôn bớt để mở khóa lại!`;
      }
    }

    if (rawErrorCode === "SAVED_ITEM.DAILY_SAVE_LIMIT_REACHED" && rawDetailText) {
      const match = rawDetailText.match(/\((\d+)\/(\d+)\)/);
      if (match) {
        return `Bạn đã đạt giới hạn lưu ${match[1]}/${match[2]} từ trong ngày hôm nay. Vui lòng thử lại vào ngày mai.`;
      }
    }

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

  // 7. Xử lý fallback theo mã HTTP Status Code chuẩn tiếng Việt (không hiển thị mã số kỹ thuật)
  if (status === 400) {
    return "Thông tin yêu cầu chưa hợp lệ. Vui lòng kiểm tra lại dữ liệu đã nhập!";
  }
  if (status === 401) {
    return "Thông tin xác thực không chính xác hoặc phiên đăng nhập đã hết hạn.";
  }
  if (status === 403) {
    return "Bạn không có quyền thực hiện thao tác này.";
  }
  if (status === 404) {
    return "Không tìm thấy dữ liệu yêu cầu hoặc nội dung đã bị xóa.";
  }
  if (status === 409) {
    return "Thao tác không thể hoàn tất do xung đột trạng thái hoặc dữ liệu đã tồn tại. Vui lòng làm mới và thử lại!";
  }
  if (status === 500) {
    return "Hệ thống đang gặp sự cố xử lý tạm thời. Vui lòng thử lại sau ít phút!";
  }
  if (status === 502 || status === 503 || status === 504) {
    return "Hệ thống đang bảo trì hoặc tạm thời mất kết nối máy chủ. Vui lòng thử lại sau!";
  }

  // 8. Nếu là lỗi kết nối mạng (Network Error) hoặc lỗi Axios thô
  if (err instanceof Error) {
    if (/network error|failed to fetch/i.test(err.message)) {
      return "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại đường truyền mạng!";
    }
    if (/timeout/i.test(err.message)) {
      return "Kết nối tới máy chủ quá thời gian chờ. Vui lòng thử lại!";
    }
    if (err.message && !/request failed with status code/i.test(err.message)) {
      return translateEnglishValidation(err.message);
    }
  }

  return fallbackMessage;
}

/**
 * Bí danh cho getApiErrorMessage tương thích ngược với các component tải lên video và quản lý bài học
 */
export const parseApiError = getApiErrorMessage;

/**
 * Kiểm tra xem thông báo lỗi có phải là lỗi trùng lặp email hay không
 */
export function isDuplicateEmailError(message?: string | null): boolean {
  if (!message || typeof message !== "string") return false;
  const lower = message.toLowerCase();
  return (
    lower.includes("đã được sử dụng bởi một tài khoản khác") ||
    lower.includes("đã được sử dụng") ||
    lower.includes("email này đã tồn tại") ||
    lower.includes("đã được đăng ký") ||
    lower.includes("duplicate email") ||
    lower.includes("duplicateemail") ||
    lower.includes("email is already taken") ||
    lower.includes("email already exists")
  );
}

/**
 * Kiểm tra xem thông báo lỗi có phải là lỗi tài khoản chưa xác thực email hay không
 */
export function isEmailNotVerifiedError(message?: string | null): boolean {
  if (!message || typeof message !== "string") return false;
  const lower = message.toLowerCase();
  return (
    lower.includes("not verified") ||
    lower.includes("not been verified") ||
    lower.includes("chưa được xác thực") ||
    lower.includes("chưa xác thực") ||
    lower.includes("email_not_verified") ||
    lower.includes("unverified")
  );
}

/**
 * Kiểm tra xem phản hồi lỗi có phải là do tài khoản đã được xác thực email trước đó rồi hay không
 */
export function isEmailAlreadyVerifiedError(err: unknown): boolean {
  if (!err) return false;

  // Kiểm tra response object từ Axios
  const data = (err as any)?.response?.data;
  if (data && typeof data === "object") {
    const errorCode = String(data.errorCode || data.code || "").toUpperCase();
    if (
      errorCode === "AUTH.USER_NO_NEED_TO_VERIFY" ||
      errorCode === "AUTH.EMAIL_ALREADY_VERIFIED" ||
      errorCode === "AUTH.ALREADY_VERIFIED"
    ) {
      return true;
    }
    const detail = String(data.detail || data.message || "").toLowerCase();
    if (
      detail.includes("no need to verify") ||
      detail.includes("already verified") ||
      detail.includes("đã được xác thực")
    ) {
      return true;
    }
  }

  if (typeof err === "string") {
    const lower = err.toLowerCase();
    return (
      lower.includes("no need to verify") ||
      lower.includes("already verified") ||
      lower.includes("user_no_need_to_verify") ||
      lower.includes("đã được xác thực")
    );
  }

  const msg = (err as any)?.message;
  if (typeof msg === "string") {
    const lower = msg.toLowerCase();
    return (
      lower.includes("no need to verify") ||
      lower.includes("already verified") ||
      lower.includes("user_no_need_to_verify") ||
      lower.includes("đã được xác thực")
    );
  }

  return false;
}
