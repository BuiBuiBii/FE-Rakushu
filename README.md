# 🎌 Rakushu (楽習) – Japanese Immersion Platform

> **Nền tảng hỗ trợ thụ đắc tiếng Nhật bằng video phụ đề tương tác thông minh.**

[![Next.js 14](https://img.shields.io/badge/Next.js-14.2-black.svg?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React 18](https://img.shields.io/badge/React-18.3-blue.svg?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC.svg?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![Backend](https://img.shields.io/badge/Backend-.NET%208.0-purple.svg?style=flat-square&logo=dotnet)](https://dotnet.microsoft.com/)
[![AI Core](https://img.shields.io/badge/AI%20Microservice-FastAPI%20%7C%20Whisper%20%7C%20GiNZA-teal.svg?style=flat-square&logo=fastapi)](https://fastapi.tiangolo.com/)

---

## 📖 1. Giới thiệu dự án (Overview)

Người học tiếng Nhật khi tiếp cận với các nguồn tài liệu bản xứ (Anime, Tin tức, Vlogs, Podcast) thường gặp rào cản lớn do tốc độ nói tự nhiên nhanh, lượng chữ Hán (Kanji) dày đặc và ngữ pháp linh hoạt. Các công cụ hiện nay chỉ dừng lại ở việc hiển thị phụ đề tĩnh, không hỗ trợ tra cứu trực tiếp hoặc giải thích sắc thái từ vựng theo ngữ cảnh.

**Rakushu** giải quyết triệt để vấn đề này bằng cách kết hợp **ASR (Nhận diện giọng nói)**, **NLP (Xử lý ngôn ngữ tự nhiên tiếng Nhật)** và **LLM (Mô hình ngôn ngữ lớn)** để biến việc xem video thụ động thành trải nghiệm học tập chủ động (Immersion Learning), cho phép tương tác trực tiếp trên từng từ của phụ đề.

---

## ✨ 2. Các luồng tính năng chính (Core Flows)

* **🎬 Flow 1 – Ingestion & Phụ đề thông minh:**
  * Tiếp nhận video người dùng tải lên hoặc đường dẫn ngoài.
  * Tự động nhận diện giọng nói tiếng Nhật kèm mốc thời gian chính xác bằng **Whisper ASR**.
  * Phân tích hình thái học bằng **GiNZA** (Tokenization, Lemmatization - đưa về từ gốc, POS Tagging, Furigana).
  * Gom cụm ngữ pháp tự nhiên (**Bunsetsu Grouping**) và dịch nghĩa câu.
* **⚡ Flow 1\* – Tối ưu hóa xử lý Video dung lượng lớn (> 10 phút):**
  * Chia nhỏ video/audio thành các segments ngắn (1–2 phút).
  * Ứng dụng kỹ thuật **Overlap (gối đầu 1–2s)** để không cắt đứt từ/câu ở ranh giới.
  * Xử lý theo cơ chế cuốn chiếu giúp giải phóng RAM/VRAM và cập nhật tiến độ (Progress Bar) thời gian thực qua SignalR.
* **🤖 Flow 2 – AI Assistant (Contextual Explanation):**
  * Tra cứu từ điển nội bộ SQLite FTS5 siêu tốc (< 200ms).
  * Khi cần giải thích chuyên sâu, hệ thống chụp lại **video frame** tại đúng thời điểm + gom câu ngữ cảnh gửi cho AI để giải thích sắc thái văn hóa, kính ngữ (Keigo) qua cơ chế Streaming (SSE).
* **🧠 Flow 3 – Ôn tập ngắt quãng thông minh (Video-Integrated SRS):**
  * Tự động tạo Flashcard lưu kèm screenshot ngữ cảnh và audio clip 3–5 giây.
  * Hỗ trợ chế độ "Replay Context" nhảy ngay về phân cảnh video tương ứng.
  * Tích hợp thuật toán **SM-2** tính toán chu kỳ lặp lại tối ưu và AI sinh Quiz tương thích (Adaptive Feedback).
* **🔍 Flow 4 – Phát hiện & Thích ứng từ mới / Tiếng lóng (OOV Adaptation):**
  * Sau bước NLP, hệ thống tự đối chiếu với Knowledge Base để phát hiện từ mới (Out-of-Vocabulary) và tiếng lóng hiện đại (ví dụ: `チルい`, `エモい`).
  * AI thẩm định ngữ cảnh để loại bỏ lỗi nghe nhầm (ASR typo/hallucination).
  * Gửi lên **Curator Dashboard** để người quản trị duyệt và tự động cập nhật lại vào từ điển hệ thống.

---

## 🛠️ 3. Kiến trúc công nghệ (Tech Stack)

| Phân hệ | Công nghệ | Mục đích sử dụng |
| :--- | :--- | :--- |
| **Frontend Web** | Next.js 14 (App Router), React 18, TypeScript | Giao diện học tương tác, Custom Video Player, Subtitle Overlay Canvas |
| **UI & Animation** | Tailwind CSS, Framer Motion, Lucide Icons | Thiết kế giao diện hiện đại, mượt mà |
| **State & Realtime** | Zustand, `@microsoft/signalr` | Quản lý state toàn cục và nhận thông báo tiến trình xử lý từ Backend |
| **Business Backend** | ASP.NET Core 8.0 (C#) | Clean Architecture, CQRS (MediatR), Authentication (JWT), EF Core |
| **AI Microservice** | Python FastAPI | OpenAI Whisper (ASR), GiNZA / spaCy (Japanese NLP), GPT-4o (Contextual explanation) |
| **Cơ sở dữ liệu** | PostgreSQL 16 & SQLite (FTS5) | PostgreSQL lưu dữ liệu ứng dụng; SQLite FTS5 tra cứu nhanh JMDict/Tatoeba |

---

## 📂 4. Cấu trúc thư mục Frontend (Project Structure)

```text
src/
├── app/                          # Next.js 14 App Router
│   ├── (auth)/                   # Nhóm trang xác thực
│   │   ├── login/                # Màn hình đăng nhập
│   │   └── register/             # Màn hình đăng ký
│   ├── curator/                  # Phân hệ dành cho Linguistic Curator
│   │   └── oov-queue/            # Hàng đợi duyệt từ mới (OOV & Slang)
│   ├── srs/                      # Phân hệ Ôn tập ngắt quãng
│   │   ├── flashcards/           # Quản lý và lật thẻ Flashcard
│   │   └── quiz/                 # Làm bài kiểm tra AI Adaptive Quiz
│   ├── upload/                   # Giao diện import video & theo dõi tiến trình
│   ├── watch/                    # Giao diện xem video học tương tác
│   │   └── [videoId]/            # Trình phát video + Interactive Subtitles
│   ├── globals.css               # Global styles & Tailwind directives
│   ├── layout.tsx                # Root layout chung
│   └── page.tsx                  # Trang chủ (Landing page)
│
├── components/                   # Reusable UI Components
│   ├── ai-assistant/             # Khung chat giải thích ngữ cảnh của AI Tutor
│   ├── dictionary/               # Modal / Popover tra cứu nhanh từ điển
│   ├── srs/                      # Thẻ Flashcard, Quiz cards
│   ├── ui/                       # Button, Dialog, Input, Progress bar...
│   └── video/                    # VideoPlayer, SubtitleCanvas, PlaybackControls
│
├── hooks/                        # Custom React Hooks (useVideoPlayer, useSubtitleSync...)
├── lib/                          # Utility functions (cn helper, formatters...)
├── services/                     # Gọi API kết nối .NET Backend & AI Service
└── types/                        # TypeScript interfaces & types (Video, Token, Subtitle, SRS...)
```

---

## 🚀 5. Hướng dẫn cài đặt & Khởi chạy (Getting Started)

### Yêu cầu tiên quyết:
* [Node.js](https://nodejs.org/) phiên bản 18.17 trở lên
* Trình quản lý gói `npm` hoặc `pnpm`

### Các bước thực hiện:

1. **Clone mã nguồn:**
   ```bash
   git clone https://github.com/BuiBuiBii/rakushu-platform.git
   cd rakushu-platform
   ```

2. **Cài đặt dependencies:**
   ```bash
   npm install
   ```

3. **Cấu hình biến môi trường:**
   Tạo file `.env.local` tại thư mục gốc của project:
   ```env
   NEXT_PUBLIC_API_BASE_URL=https://localhost:7001/api
   NEXT_PUBLIC_SIGNALR_HUB_URL=https://localhost:7001/hubs/video-progress
   ```

4. **Khởi chạy môi trường phát triển (Development):**
   ```bash
   npm run dev
   ```
   Mở trình duyệt và truy cập: [http://localhost:3000](http://localhost:3000)

5. **Build cho môi trường Production:**
   ```bash
   npm run build
   npm run start
   ```

---

## 👥 6. Đội ngũ thực hiện & Giảng viên (Team & Mentors)

* **Giảng viên hướng dẫn:** Thầy Lê Nguyễn Sơn Vũ (`VuLNS@fe.edu.vn`)
* **Thành viên nhóm sinh viên (K18 - Đại học FPT TP.HCM):**
  * **Trần Hoàng Hòa** (Leader) – `SE184053`
  * **Trần Hoàng Huy** – `SE180580`
  * **Bùi Đức Anh** – `SE184981`
  * **Trần Quang Hiếu** – `SE190388`
