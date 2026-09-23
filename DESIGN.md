# 🎌 Rakushu UI/UX Design System (Taste-Skill + Impeccable)

> **Mục tiêu**: Định hình gu thẩm mỹ cao cấp (Modern Japanese Minimalist - Anti AI Slop), kết hợp kỷ luật kỹ thuật UX chuẩn mực (WCAG Accessibility, đủ các trạng thái Loading / Empty / Error, tối ưu phụ đề tiếng Nhật).

---

## 1. Aesthetic Direction (Gu thẩm mỹ & Chống "AI Slop")

### 🚫 Những lỗi AI sáo rỗng TUYỆT ĐỐI TRÁNH:
1. **Generic Purple/Indigo Gradient**: Không dùng nền gradient tím xanh mặc định của AI (như phong cách generic SaaS).
2. **Card-in-Card Syndrome**: Không bọc card trong card quá nhiều tầng gây nặng nề thị giác.
3. **Floating Icon in Rounded Square**: Không lạm dụng icon trôi nổi trong các hộp bo góc ở đầu mọi tiêu đề.
4. **Pure Black & Pure Gray**: Không dùng đen tuyệt đối (`#000000`) hay xám chết chóc (`#808080`). Hãy dùng xám pha ấm (`neutral-800` / `neutral-900`) hoặc slate có sắc thái.

### 🎨 Bảng 3 màu chủ đạo cốt lõi (Core Brand Palette)
- 🟢 **Xanh matcha (`#5B8267`) - MÀU CHỦ ĐẠO CHÍNH**: Dùng cho Tab đang kích hoạt ("Giải thích & Ghi chú", "Phụ đề", "Trợ lý AI"), gạch chân từ vựng đang chọn trên video, Nút Play và thanh tiến trình video, badge "ĐANG PHÁT", nút "✓ Đã lưu vào Flashcard SRS".
- 🔵 **Xanh trời (`#2E90D9`)**: Dùng cho nút "Đăng nhập", các pill xanh dương và một số điểm nhấn phụ trợ.
- 🟠 **Cam mật ong (`#E8A33D`)**: Dùng cho pill cam/nét lượn sóng, icon sao ⭐ Flashcard, streak học tập.
- **Nền & Chữ**: Nền `bg-[#F8FAFC]` hoặc rạp phim `bg-neutral-900`, chữ chính `text-[#2D3436]`.

> **Lưu ý kiến trúc học tập**:
> 1. Không dùng Popover nổi đè lên video. Khi click từ vựng trên video, chi tiết mở ra ở tab "GIẢI THÍCH & GHI CHÚ" bên phải.
> 2. Bỏ phần phân chia cấp bậc từ N1 đến N5 khỏi giao diện học tập để người học tập trung hoàn toàn vào ngữ cảnh thực tế.
> 3. Nút lặp câu chuyển thành cơ chế "Phát lại ↺ (Replay 1 lần)": người học bấm 1 lần để nghe lại câu đó rồi thôi, không giữ trạng thái lặp vô tận (riết).

---

## 2. Japanese & CJK Typography Standards

Giao diện học tiếng Nhật có các yêu cầu đặc thù về hiển thị chữ Hán và Furigana:

1. **Phân tách Font rõ ràng**:
   - Giao diện chữ Latin (Menu, tiếng Việt, nút bấm, số liệu): `font-sans` (`Hanken Grotesk`).
   - Phụ đề, từ vựng, ngữ pháp tiếng Nhật (Kanji/Kana): `font-japanese` (`Noto Sans JP`).
2. **Quy tắc Furigana (`<ruby>` & `<rt>`)**:
   - Mọi dòng có chứa phụ đề Furigana bắt buộc dùng `line-height >= 2.0` (class `leading-loose` hoặc class riêng `.furigana-line`) để chữ phiên âm trên đầu không bị đè lên dòng trên.
   - Thẻ `<rt>` có kích thước `0.55em - 0.65em`, chữ mờ nhẹ (`text-neutral-500`), thuộc tính `user-select: none` để người dùng bôi đen câu không bị dính chữ Furigana.
3. **Cấm dùng Tight Tracking**:
   - Tuyệt đối **không** dùng `tracking-tighter` hay `tracking-tight` trên văn bản tiếng Nhật vì sẽ làm các nét Kanji dính vào nhau gây khó đọc.

---

## 3. Engineering Discipline (Chuẩn mực UX & Resilience từ Impeccable)

### 🛡️ Quy tắc "Đủ 3 trạng thái bất đồng bộ" (State Completeness)
Mọi component lấy dữ liệu từ Backend (.NET 8) hoặc AI Microservice (Whisper/GiNZA) **bắt buộc** phải có đủ 3 trạng thái:
1. **Loading State**:
   - Dùng Skeleton nhẹ nhàng (`animate-pulse bg-slate-200 rounded`) mô phỏng đúng bố cục sắp hiển thị.
   - Tránh dùng spinner toàn màn hình gây giật mắt.
2. **Empty State**:
   - Không được để khoảng trắng vô hồn khi không có dữ liệu (chưa có video, chưa có flashcard, không tìm thấy từ vựng).
   - Phải có: Icon minh họa tinh gọn + Câu thông báo thân thiện + Nút hành động (Call To Action - ví dụ: "Tải video đầu tiên lên", "Lưu từ mới").
3. **Error State**:
   - Khi mất kết nối SignalR hoặc API lỗi: Hiển thị badge hoặc alert tinh tế kèm nút "Thử lại" (Retry).

### 📱 Tương tác cảm ứng & Khả năng truy cập (Accessibility & Ergonomics)
- **Kích thước vùng bấm (Touch Target Size)**: Nút play/pause, nút bookmark, token từ vựng trên video phải có vùng bấm tối thiểu `44px x 44px` trên thiết bị cảm ứng (dùng `min-h-[44px] min-w-[44px]` hoặc padding tương ứng).
- **Phím tắt Video Player (Keyboard Accessibility)**: Hỗ trợ phím Space (Play/Pause), Phím J/L (Tua lùi/tiến 5s), Phím K (Tạm dừng), Phím mũi tên lên/xuống (Âm lượng).

---

## 4. Z-Index Hierarchy (Thứ tự lớp hiển thị)

Để tránh hiện tượng phụ đề đè lên thanh điều khiển hoặc popover từ điển bị che khuất:
- `z-0`: Video canvas / HTML5 video element.
- `z-10`: Subtitle Canvas / Token overlay.
- `z-20`: Video Controls Bar (Play/Pause, Slider, Volume).
- `z-30`: Popover tra từ vựng tức thì (Instant Quick Dict).
- `z-40`: Side Drawer / Floating AI Assistant Chat.
- `z-50`: Modals (Import Video Modal, Confirm Dialogs).
- `z-60`: Toast notifications.

---

## 5. Cú pháp gọi AI nhanh khi code:
- Khi tạo component mới: *"Tạo [Tên Component] tuân thủ các quy tắc trong DESIGN.md (chú ý font tiếng Nhật và đủ các trạng thái loading/empty)."*
- Khi review / soi lỗi: *"Hãy đóng vai Chuyên gia UX kiểm tra component này theo các tiêu chuẩn trong DESIGN.md."*
