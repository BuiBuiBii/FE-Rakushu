export default function HomePage() {
  return (
    <div className="py-12 flex flex-col items-center text-center space-y-6">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-xs text-slate-300">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        Hệ thống AI Subtitle & SRS đã sẵn sàng
      </div>

      <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight max-w-3xl">
        Thụ đắc tiếng Nhật tự nhiên qua{" "}
        <span className="bg-gradient-to-r from-rose-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
          Video tương tác thông minh
        </span>
      </h1>

      <p className="text-slate-400 max-w-2xl text-base md:text-lg">
        Tự động ngắt cụm Bunsetsu, hiển thị Furigana, trợ lý AI giải thích ngữ cảnh phân cảnh phim và ôn tập ngắt quãng SM-2.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
        <a
          href="/watch/demo"
          className="px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold transition-all shadow-lg shadow-rose-950"
        >
          Học thử ngay (Demo Video)
        </a>
        <a
          href="/upload"
          className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold transition-all border border-slate-700"
        >
          Tải video lên xử lý (Flow 1)
        </a>
      </div>
    </div>
  );
}
