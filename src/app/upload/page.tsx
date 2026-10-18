"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Copy,
  Check,
  FileVideo,
  Languages,
  Layers,
  Sparkles,
  Eye,
  Lock,
  Globe,
  Upload,
  Image as ImageIcon,
  HelpCircle,
  Clock,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  Send,
  Edit3,
} from "lucide-react";
import { LogoIcon } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

const CATEGORIES = [
  { id: "c1", code: "ENTERTAINMENT", name: "🎬 Anime & Giải trí (Hoạt hình & Đàm thoại)" },
  { id: "c2", code: "LEARNING", name: "📺 Học tập & Tin tức NHK (Thời sự & Xã hội)" },
  { id: "c3", code: "TRAVEL", name: "✈️ Du lịch & Đời sống (Vlog & Văn hóa Nhật)" },
  { id: "c4", code: "BUSINESS", name: "💼 Kinh doanh & Công việc (Business Japanese)" },
  { id: "c5", code: "CULTURE", name: "🏯 Văn hóa truyền thống & Lịch sử Nhật Bản" },
  { id: "c6", code: "WELLNESS", name: "🌿 Đời sống & Sức khỏe (Ẩm thực & Thể thao)" },
];

const JLPT_LEVELS = [
  { code: "ALL", label: "Mọi cấp độ (All levels)" },
  { code: "N5", label: "N5 - Cơ bản (Sơ cấp 1)" },
  { code: "N4", label: "N4 - Sơ cấp (Sơ cấp 2)" },
  { code: "N3", label: "N3 - Trung cấp" },
  { code: "N2", label: "N2 - Trung cao cấp" },
  { code: "N1", label: "N1 - Cao cấp" },
];

function UploadDetailsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Video metadata
  const [videoKey, setVideoKey] = useState<string>("");
  const [fileName, setFileName] = useState<string>("video.mp4");
  const [fileSize, setFileSize] = useState<number>(0);

  // Form states
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [category, setCategory] = useState<string>(CATEGORIES[0].id);
  const [targetLevel, setTargetLevel] = useState<string>("N3");
  const [visibility, setVisibility] = useState<"public" | "unlisted" | "private">("public");
  const [enableAiSubtitles, setEnableAiSubtitles] = useState<boolean>(true);

  // Copy state
  const [copiedKey, setCopiedKey] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Active wizard step: 1: Tải file lên (Đã xong), 2: Điền thông tin video, 3: Xác nhận & Gửi kiểm duyệt
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(2);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  useEffect(() => {
    // 1. Đọc từ query params
    const qKey = searchParams.get("key");
    const qName = searchParams.get("name");
    const qSize = searchParams.get("size");

    if (qKey) setVideoKey(qKey);
    if (qName) {
      setFileName(qName);
      setTitle(qName.replace(/\.[^/.]+$/, ""));
    }
    if (qSize) setFileSize(parseInt(qSize, 10) || 0);

    // 2. Dự phòng: đọc từ sessionStorage
    if (typeof window !== "undefined") {
      try {
        const stored = sessionStorage.getItem("rakushu_uploaded_video");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (!qKey && parsed.key) setVideoKey(parsed.key);
          if (!qName && parsed.name) {
            setFileName(parsed.name);
            setTitle(parsed.name.replace(/\.[^/.]+$/, ""));
          }
          if (!qSize && parsed.size) setFileSize(parsed.size);
        }
      } catch (err) {
        console.error("Lỗi khi đọc sessionStorage:", err);
      }
    }
  }, [searchParams]);

  const handleCopyKey = () => {
    if (!videoKey) return;
    navigator.clipboard.writeText(videoKey);
    setCopiedKey(true);
    showToast("Đã sao chép mã khóa S3 vào bộ nhớ tạm!");
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const handleSaveAndProceed = () => {
    if (!title.trim()) {
      alert("Vui lòng nhập tiêu đề cho video của bạn.");
      return;
    }
    showToast("🎉 Đã lưu thông tin video và gửi yêu cầu kiểm duyệt thành công!");
    setTimeout(() => {
      router.push("/video_library");
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans pb-24">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Sticky Header Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-8 lg:px-10 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/video_library"
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors shrink-0"
            title="Quay lại thư viện video"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          <div className="w-7 h-7 shrink-0">
            <LogoIcon className="w-full h-full" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight truncate">
                {title || fileName}
              </h1>
            </div>
            <p className="text-[11px] text-slate-500 truncate hidden sm:block">
              Tệp: {fileName} • {fileSize > 0 ? formatBytes(fileSize) : "Sẵn sàng"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              showToast("Đã lưu bản nháp video!");
            }}
            className="px-3.5 py-1.5 rounded-full border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-all cursor-pointer"
          >
            Lưu nháp
          </button>

          {activeStep === 2 ? (
            <button
              type="button"
              onClick={() => {
                if (!title.trim()) {
                  alert("Vui lòng nhập tiêu đề cho video của bạn.");
                  return;
                }
                setActiveStep(3);
              }}
              className="inline-flex items-center gap-1.5 px-5 py-1.5 rounded-full bg-[#5B8267] text-white text-xs font-bold hover:bg-[#4a6b54] transition-all shadow-xs active:scale-95 cursor-pointer"
            >
              <span>Tiếp theo</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSaveAndProceed}
              className="inline-flex items-center gap-1.5 px-5 py-1.5 rounded-full bg-[#5B8267] text-white text-xs font-bold hover:bg-[#4a6b54] transition-all shadow-xs active:scale-95 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Gửi kiểm duyệt</span>
            </button>
          )}
        </div>
      </header>

      {/* 2. Stepper Tabs (3 Bước: Tải lên -> Điền thông tin -> Xác nhận & Gửi) */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-8 lg:px-10">
        <div className="w-full flex items-center gap-4 sm:gap-8 overflow-x-auto no-scrollbar text-xs font-bold py-3">
          {/* BƯỚC 1: TẢI FILE LÊN (ĐÃ HOÀN THÀNH) */}
          <div className="flex items-center gap-2 py-1 select-none whitespace-nowrap">
            <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] shadow-xs">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-800">1. Tải video lên</span>
              <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200/80">
                Đã hoàn thành
              </span>
            </div>
          </div>

          <ChevronRight className="w-4 h-4 text-slate-300 hidden sm:block shrink-0" />

          {/* BƯỚC 2: ĐIỀN THÔNG TIN VIDEO */}
          <button
            type="button"
            onClick={() => setActiveStep(2)}
            className={cn(
              "flex items-center gap-2 py-1 border-b-2 transition-all cursor-pointer whitespace-nowrap",
              activeStep === 2
                ? "border-[#5B8267] text-[#5B8267]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            <span
              className={cn(
                "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono",
                activeStep === 2
                  ? "bg-[#5B8267]/15 text-[#5B8267] font-bold"
                  : activeStep > 2
                  ? "bg-emerald-500 text-white"
                  : "bg-slate-100 text-slate-500"
              )}
            >
              {activeStep > 2 ? <Check className="w-3 h-3 stroke-[3]" /> : "2"}
            </span>
            <span>2. Điền thông tin video</span>
          </button>

          <ChevronRight className="w-4 h-4 text-slate-300 hidden sm:block shrink-0" />

          {/* BƯỚC 3: XÁC NHẬN VÀ GỬI VIDEO KIỂM DUYỆT */}
          <button
            type="button"
            onClick={() => {
              if (!title.trim()) {
                alert("Vui lòng nhập tiêu đề cho video trước khi chuyển sang bước xác nhận.");
                return;
              }
              setActiveStep(3);
            }}
            className={cn(
              "flex items-center gap-2 py-1 border-b-2 transition-all cursor-pointer whitespace-nowrap",
              activeStep === 3
                ? "border-[#5B8267] text-[#5B8267]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            <span
              className={cn(
                "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono",
                activeStep === 3
                  ? "bg-[#5B8267]/15 text-[#5B8267] font-bold"
                  : "bg-slate-100 text-slate-500"
              )}
            >
              3
            </span>
            <span>3. Xác nhận &amp; Gửi video kiểm duyệt</span>
          </button>
        </div>
      </div>

      {/* 3. Main Form Content Area */}
      <main className="w-full px-4 sm:px-8 lg:px-10 pt-6 sm:pt-8 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-10 items-start">
          {/* CỘT TRÁI */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-6">
            {activeStep === 2 ? (
              <>
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    Bước 2: Điền thông tin video
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Điền thông tin mô tả chi tiết để bài học tiếng Nhật của bạn hiển thị đẹp mắt và dễ tìm kiếm.
                  </p>
                </div>

                {/* 1. Tiêu đề video */}
                <div className="space-y-1.5 p-4 rounded-2xl bg-white border border-slate-200 focus-within:border-[#5B8267] focus-within:ring-2 focus-within:ring-[#5B8267]/20 transition-all shadow-xs">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>Tiêu đề (bắt buộc)</span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {title.length}/100
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={100}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Thêm tiêu đề mô tả nội dung video của bạn..."
                    className="w-full bg-transparent text-sm sm:text-base font-semibold text-slate-900 focus:outline-none placeholder:text-slate-400"
                  />
                  <span className="text-[11px] text-slate-500 block">
                    Tiêu đề ngắn gọn, hấp dẫn giúp người học dễ dàng nhận diện chủ đề học.
                  </span>
                </div>

                {/* 2. Mô tả video */}
                <div className="space-y-1.5 p-4 rounded-2xl bg-white border border-slate-200 focus-within:border-[#5B8267] focus-within:ring-2 focus-within:ring-[#5B8267]/20 transition-all shadow-xs">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>Mô tả video</span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {description.length}/5000
                    </span>
                  </div>
                  <textarea
                    rows={5}
                    maxLength={5000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Giới thiệu cho người xem về video của bạn, bối cảnh đàm thoại, từ vựng hay các cấu trúc ngữ pháp cần lưu ý..."
                    className="w-full bg-transparent text-xs sm:text-sm text-slate-900 focus:outline-none placeholder:text-slate-400 resize-none leading-relaxed"
                  />
                </div>

                {/* 3. Hình thu nhỏ (Thumbnail) */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-xs">
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">
                      Hình thu nhỏ (Thumbnail)
                    </span>
                    <span className="text-[11px] text-slate-500 block mt-0.5">
                      Chọn hoặc tải lên một hình ảnh thu hút sự chú ý của người xem bài học.
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    {/* Nút tải thumbnail */}
                    <div className="aspect-video rounded-xl border border-dashed border-slate-300 hover:border-[#5B8267] bg-slate-50 hover:bg-slate-100/80 flex flex-col items-center justify-center gap-1.5 text-slate-600 hover:text-slate-900 cursor-pointer transition-all">
                      <ImageIcon className="w-5 h-5 text-slate-500" />
                      <span className="text-[11px] font-bold">Tải hình thu nhỏ</span>
                    </div>

                    {/* 3 Khung hình trích xuất tự động */}
                    {[1, 2, 3].map((frameIdx) => (
                      <div
                        key={frameIdx}
                        className="aspect-video rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-500 text-xs font-mono relative overflow-hidden group hover:border-[#5B8267] cursor-pointer transition-all"
                      >
                        <span>Khung {frameIdx}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 4. Thể loại & Trình độ JLPT */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Thể loại */}
                  <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2 shadow-xs">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-sky-600" />
                      <span>Thể loại nội dung</span>
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#5B8267] focus:ring-2 focus:ring-[#5B8267]/20 cursor-pointer"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Trình độ JLPT */}
                  <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2 shadow-xs">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Trình độ phù hợp (JLPT)</span>
                    </label>
                    <select
                      value={targetLevel}
                      onChange={(e) => setTargetLevel(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#5B8267] focus:ring-2 focus:ring-[#5B8267]/20 cursor-pointer"
                    >
                      {JLPT_LEVELS.map((lvl) => (
                        <option key={lvl.code} value={lvl.code}>
                          {lvl.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 5. Phụ đề AI & Ngôn ngữ */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-4 shadow-xs">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Languages className="w-4 h-4 text-emerald-600" />
                      <span className="text-xs font-bold text-slate-900">
                        Tự động bóc tách phụ đề &amp; Furigana bằng AI
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Hệ thống AI sẽ nhận dạng giọng nói tiếng Nhật, tạo phụ đề song ngữ và chú thích ngữ pháp.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={enableAiSubtitles}
                    onChange={(e) => setEnableAiSubtitles(e.target.checked)}
                    className="w-4 h-4 rounded text-[#5B8267] focus:ring-[#5B8267] bg-slate-50 border-slate-300 cursor-pointer"
                  />
                </div>

                {/* Nút tiếp theo sang bước 3 */}
                <div className="pt-2 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (!title.trim()) {
                        alert("Vui lòng nhập tiêu đề cho video của bạn.");
                        return;
                      }
                      setActiveStep(3);
                    }}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#5B8267] text-white font-bold text-xs hover:bg-[#4a6b54] transition-all shadow-xs active:scale-95 cursor-pointer"
                  >
                    <span>Tiếp theo: Xác nhận &amp; Gửi video kiểm duyệt</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              /* BƯỚC 3: XÁC NHẬN VÀ GỬI VIDEO KIỂM DUYỆT */
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    Bước 3: Xác nhận &amp; Gửi video kiểm duyệt
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Xem lại toàn bộ thông tin chi tiết của bài học và xác nhận trước khi gửi yêu cầu đến đội ngũ kiểm định (Curator).
                  </p>
                </div>

                {/* Card tóm tắt thông tin */}
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Thông tin bài học đã điền
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveStep(2)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#5B8267] hover:underline cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Chỉnh sửa lại</span>
                    </button>
                  </div>

                  <div className="space-y-3.5 text-xs">
                    <div>
                      <span className="text-slate-500 block text-[11px] font-semibold">Tiêu đề bài học:</span>
                      <p className="font-bold text-slate-900 text-sm mt-0.5">{title}</p>
                    </div>

                    <div>
                      <span className="text-slate-500 block text-[11px] font-semibold">Mô tả nội dung:</span>
                      <p className="text-slate-700 whitespace-pre-wrap leading-relaxed mt-0.5 bg-slate-50 p-3.5 rounded-xl border border-slate-100 text-xs">
                        {description || "Chưa có mô tả chi tiết."}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                        <span className="text-slate-500 text-[11px] block font-semibold">Thể loại nội dung:</span>
                        <p className="font-bold text-slate-900">
                          {CATEGORIES.find((c) => c.id === category)?.name || category}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                        <span className="text-slate-500 text-[11px] block font-semibold">Trình độ phù hợp (JLPT):</span>
                        <p className="font-bold text-slate-900">
                          {JLPT_LEVELS.find((l) => l.code === targetLevel)?.label || targetLevel}
                        </p>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                      <span className="text-slate-700 font-semibold">Trích xuất phụ đề AI &amp; Furigana:</span>
                      <span
                        className={cn(
                          "text-[11px] font-bold px-2.5 py-0.5 rounded-full border",
                          enableAiSubtitles
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-600 border-slate-200"
                        )}
                      >
                        {enableAiSubtitles ? "Đã bật tự động" : "Tắt"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card quy chuẩn kiểm định */}
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3.5">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                    Quy chuẩn kiểm định Rakushu
                  </span>

                  <div className="space-y-2.5 text-xs text-slate-600">
                    <div className="flex items-start gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </div>
                      <p>Video tải lên đã được lưu trữ an toàn trên Amazon S3 và chuyển mã tối ưu cho học viên.</p>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </div>
                      <p>Nội dung phù hợp cho việc học tiếng Nhật, không vi phạm bản quyền hay điều khoản dịch vụ.</p>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </div>
                      <p>Sau khi gửi, Curator sẽ kiểm tra nội dung và phê duyệt hiển thị trên thư viện video của Rakushu.</p>
                    </div>
                  </div>
                </div>

                {/* Nút hành động ở bước 3 */}
                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveStep(2)}
                    className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 transition-all cursor-pointer"
                  >
                    ← Quay lại chỉnh sửa
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveAndProceed}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#5B8267] text-white font-bold text-xs hover:bg-[#4a6b54] transition-all shadow-md active:scale-95 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Xác nhận &amp; Gửi video kiểm duyệt</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* CỘT PHẢI: Card Preview Video (5 Cột trên lg, 4 Cột trên xl - Dính theo scroll) */}
          <div className="lg:col-span-5 xl:col-span-4 sticky top-24 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              {/* Thumbnail / Video Box Preview */}
              <div className="aspect-video w-full bg-slate-100 relative flex items-center justify-center border-b border-slate-200">
                <FileVideo className="w-12 h-12 text-slate-400" />
                <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-slate-900/85 text-[10px] font-mono text-white font-bold">
                  1080p HD
                </span>
              </div>

              {/* Thông tin kỹ thuật & Đường link S3 */}
              <div className="p-4 sm:p-5 space-y-3.5 text-xs">
                <div>
                  <span className="text-[11px] text-slate-500 block uppercase tracking-wider font-semibold">
                    Đường dẫn tệp trên S3
                  </span>
                  <div className="mt-1 flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="font-mono text-[11px] text-[#5B8267] font-semibold truncate">
                      {videoKey || "Chưa có mã khóa S3"}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyKey}
                      className="p-1 rounded text-slate-400 hover:text-slate-800 hover:bg-slate-200 transition-colors cursor-pointer shrink-0"
                      title="Sao chép S3 key"
                    >
                      {copiedKey ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1 border-t border-slate-200">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Tên tệp gốc:</span>
                    <strong className="text-slate-900 font-medium truncate max-w-[170px]">
                      {fileName}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Dung lượng:</span>
                    <span className="font-mono text-slate-700 font-bold">
                      {fileSize > 0 ? formatBytes(fileSize) : "---"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Độ phân giải:</span>
                    <span className="text-slate-700">Gốc (Tự động thích ứng)</span>
                  </div>
                </div>

                {/* Trạng thái kiểm tra */}
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200/80 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 text-emerald-700 font-bold text-[11px]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Trạng thái kiểm tra hoàn tất</span>
                  </div>
                  <p className="text-[10px] text-emerald-600/90">
                    Tệp video đã được lưu trữ an toàn trên bucket S3 riêng biệt của Rakushu.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function UploadPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center text-slate-400 text-xs">
          Đang tải trang chi tiết video...
        </div>
      }
    >
      <UploadDetailsContent />
    </Suspense>
  );
}
