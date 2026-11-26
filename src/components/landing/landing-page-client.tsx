"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Play } from "lucide-react";
import toast from "react-hot-toast";
import { Logo, LogoIcon } from "@/components/ui/logo";
import { AmbientVideoWall, type WallTone } from "./ambient-video-wall";
import {
  HOW_IT_WORKS_STEPS,
  REAL_LIFE_CONTEXTS,
  ROTATING_JP_GREETINGS,
} from "./landing-data";
import { LandingInteractiveDemo } from "./landing-interactive-demo";
import { LandingShadowingSection } from "./landing-shadowing-section";
import { LandingReviewSection } from "./landing-review-section";
import { LandingPricingSection } from "./landing-pricing-section";
import { AboutModal, VideoImportModal } from "./landing-modals";

export function LandingPageClient() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [wallTone, setWallTone] = useState<WallTone>("soft");
  const [greetingIdx, setGreetingIdx] = useState(0);
  const [greetingVisible, setGreetingVisible] = useState(true);

  const [demoSentenceIdx, setDemoSentenceIdx] = useState(0);
  const [demoTokenIdx, setDemoTokenIdx] = useState(3);
  const [savedWordCount, setSavedWordCount] = useState(148);

  const [aboutOpen, setAboutOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const heroContentRef = useRef<HTMLDivElement | null>(null);

  // Rotating Japanese greeting pill in Hero
  useEffect(() => {
    let fadeTimer: number | undefined;
    const interval = window.setInterval(() => {
      setGreetingVisible(false);
      fadeTimer = window.setTimeout(() => {
        setGreetingIdx((prev) => (prev + 1) % ROTATING_JP_GREETINGS.length);
        setGreetingVisible(true);
      }, 260);
    }, 3200);

    return () => {
      window.clearInterval(interval);
      if (fadeTimer) window.clearTimeout(fadeTimer);
    };
  }, []);

  // Scroll progress bar, frosted navbar state, and gentle hero parallax
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      setIsScrolled(scrollTop > 30);

      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (progressBarRef.current && docHeight > 0) {
        const pct = Math.min(100, (scrollTop / docHeight) * 100);
        progressBarRef.current.style.width = `${pct}%`;
      }

      if (heroContentRef.current && scrollTop < window.innerHeight) {
        heroContentRef.current.style.transform = `translate3d(0, ${scrollTop * 0.14}px, 0)`;
        heroContentRef.current.style.opacity = `${Math.max(0.15, 1 - scrollTop / (window.innerHeight * 0.9))}`;
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Scroll reveal observer for all [data-landing-motion] elements
  useEffect(() => {
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>("[data-landing-motion]"),
    );

    if (!("IntersectionObserver" in window)) {
      elements.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const target = entry.target as HTMLElement;
          const delay = parseInt(target.getAttribute("data-delay") || "0", 10);
          if (entry.isIntersecting) {
            target.style.transitionDelay = `${delay}ms`;
            target.classList.add("is-visible");
            observer.unobserve(target);
          }
        });
      },
      { threshold: 0.05, rootMargin: "0px 0px 40px 0px" },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleSelectSentence = (sentenceIdx: number, tokenIdx = 0) => {
    setDemoSentenceIdx(sentenceIdx);
    setDemoTokenIdx(tokenIdx);
  };

  const handleSaveWord = (meaning: string) => {
    setSavedWordCount((prev) => prev + 1);
    toast.success(
      `Đã lưu "${meaning}" kèm khung hình & âm thanh 4 giây vào mục ôn tập!`,
    );
  };

  const handleReplayContext = () => {
    setDemoSentenceIdx(0);
    setDemoTokenIdx(3);
    const demoEl = document.getElementById("interactive-demo");
    demoEl?.scrollIntoView({ behavior: "smooth" });
    toast.success("Đã chuyển tới đúng mốc 00:14 trong video gốc!");
  };

  const handleSubmitVideoImport = (url: string) => {
    setImportOpen(false);
    const demoEl = document.getElementById("interactive-demo");
    demoEl?.scrollIntoView({ behavior: "smooth" });
    toast.success(
      url
        ? "Đang nhận diện giọng nói và tạo phụ đề tương tác từ video của bạn..."
        : "Đang mở video mẫu để bạn trải nghiệm phụ đề tương tác ngay!",
    );
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 text-[#2D3436] dark:text-slate-100 font-sans antialiased overflow-x-hidden selection:bg-[#5B8267] selection:text-white">
      {/* Top Scroll Progress Indicator */}
      <div
        ref={progressBarRef}
        aria-hidden="true"
        className="fixed top-0 left-0 h-[3px] w-0 bg-gradient-to-r from-[#5B8267] via-[#7da78c] to-[#2E90D9] z-50 pointer-events-none transition-[width] duration-75"
      />

      {/* ==================== NAVBAR ==================== */}
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${isScrolled
          ? "bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 shadow-sm"
          : "bg-transparent"
          }`}
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="flex items-center justify-between h-20">
            <Logo
              size="sm"
              href="#hero"
              subtitle="Học tiếng Nhật qua video"
            />

            <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-slate-600 dark:text-slate-300">
              <a
                href="#steps"
                className="hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors"
              >
                Cách hoạt động
              </a>
              <a
                href="#interactive-demo"
                className="hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors"
              >
                Demo
              </a>
              <a
                href="#shadowing"
                className="hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors"
              >
                Luyện nói
              </a>
              <a
                href="#smart-review"
                className="hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors"
              >
                Ôn tập
              </a>
              <a
                href="#pricing"
                className="hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors"
              >
                Gói học
              </a>
              <button
                type="button"
                onClick={() => setAboutOpen(true)}
                className="hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors"
              >
                Về Rakushu
              </button>
            </nav>

            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="hidden sm:inline-block px-4 py-2 text-xs font-semibold text-[#2D3436] dark:text-slate-200 hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors"
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className="px-5 py-2.5 rounded-full bg-[#5B8267] hover:bg-[#4a6b54] dark:hover:bg-[#6b9678] text-white text-xs font-semibold shadow-sm transition-all active:scale-95"
              >
                Bắt đầu miễn phí
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* ==================== SECTION 1: HERO ==================== */}
      <section
        id="hero"
        className="relative min-h-screen flex flex-col justify-between pt-24 pb-8 overflow-hidden bg-[#f8fafc] dark:bg-slate-950"
      >
        <AmbientVideoWall variant="hero" tone={wallTone} />

        {/* Centered Hero Content */}
        <div
          ref={heroContentRef}
          className="relative z-10 max-w-3xl w-full mx-auto px-5 sm:px-8 my-auto text-center space-y-7 will-change-transform"
        >
          {/* Rotating Japanese Greeting Pill */}
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/90 dark:bg-[#151f28]/90 backdrop-blur-md border border-slate-200/90 dark:border-[#7da78c]/35 shadow-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-[#5B8267] dark:bg-[#b5dec0]" />
            <span
              className={`font-japanese text-xs sm:text-sm font-medium text-[#2D3436] dark:text-slate-100 transition-opacity duration-300 ${greetingVisible ? "opacity-100" : "opacity-0"
                }`}
            >
              {ROTATING_JP_GREETINGS[greetingIdx]}
            </span>
          </div>

          {/* Main Headline */}
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-[#2D3436] dark:text-white leading-[1.08] tracking-tight">
            Học tiếng Nhật
            <br />
            <span className="italic font-bold text-[#5B8267] dark:text-[#b5dec0]">
              qua từng thước phim.
            </span>
          </h1>

          {/* One-line Value Subtitle */}
          <p className="text-base sm:text-lg text-slate-700 dark:text-slate-300 max-w-xl mx-auto leading-relaxed">
            Phụ đề tách cụm tự nhiên, phiên âm tức thì và trợ lý AI giải thích
            ngữ cảnh ngay trên trình duyệt.
          </p>

          {/* Web CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#5B8267] hover:bg-[#4a6b54] dark:hover:bg-[#6b9678] text-white text-sm font-semibold shadow-lg hover:scale-[1.02] active:scale-95 transition-all"
            >
              <span>Dán link YouTube / Video</span>
              <ArrowRight className="w-4 h-4 text-[#d8efe0]" />
            </button>
            <a
              href="#interactive-demo"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/95 dark:bg-[#151f28]/95 hover:bg-white dark:hover:bg-[#1c2935] border border-slate-200 dark:border-slate-700 text-[#2D3436] dark:text-slate-100 text-sm font-semibold shadow-sm transition-all"
            >
              <Play className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] fill-current" />
              <span>Thử Demo trực tiếp</span>
            </a>
          </div>
        </div>

        {/* Minimal Hero Footer */}
        <div className="relative z-10 max-w-[1280px] w-full mx-auto px-5 sm:px-8 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
          <span className="hidden sm:inline font-semibold text-[#2D3436]/80 dark:text-slate-300">
            Rakushu • 楽習
          </span>
          <a
            href="#steps"
            className="mx-auto sm:mx-0 flex items-center gap-1.5 hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors font-medium"
          >
            <span>Cuộn xuống</span>
            <ChevronDown className="w-4 h-4 animate-bounce" />
          </a>
          <div className="hidden sm:flex items-center gap-2 bg-white/85 dark:bg-[#151f28]/85 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700">
            <span className="text-[10px] font-semibold text-[#2D3436] dark:text-slate-200">
              {wallTone === "soft" ? "Tự nhiên" : "Điện ảnh"}
            </span>
            <button
              type="button"
              onClick={() => setWallTone("soft")}
              title="Tông Tự nhiên"
              aria-label="Chọn tông nền Tự nhiên"
              className={`w-4 h-4 rounded-full bg-gradient-to-br from-[#89b096] to-[#5B8267] border-2 transition-opacity ${wallTone === "soft"
                ? "border-[#2D3436] dark:border-white opacity-100"
                : "border-transparent opacity-65 hover:opacity-100"
                }`}
            />
            <button
              type="button"
              onClick={() => setWallTone("cinema")}
              title="Tông Điện ảnh"
              aria-label="Chọn tông nền Điện ảnh"
              className={`w-4 h-4 rounded-full bg-gradient-to-br from-[#2E90D9] to-[#1d2d3b] border-2 transition-opacity ${wallTone === "cinema"
                ? "border-[#2D3436] dark:border-white opacity-100"
                : "border-transparent opacity-65 hover:opacity-100"
                }`}
            />
          </div>
        </div>
      </section>

      {/* ==================== SECTION 2: 4 STEPS ==================== */}
      <section
        id="steps"
        className="bg-white dark:bg-[#0e161e] py-20 lg:py-24 border-t border-slate-200/80 dark:border-slate-800/80 overflow-hidden"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div data-landing-motion="blur" className="text-center mb-14">
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#2D3436] dark:text-white">
              Bốn bước để{" "}
              <span className="italic font-semibold text-[#5B8267] dark:text-[#b5dec0]">
                hiểu trọn video Nhật
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {HOW_IT_WORKS_STEPS.map((step, idx) => (
              <div
                key={step.number}
                data-landing-motion="up"
                data-delay={String(idx * 120)}
                className={`rounded-3xl bg-[#f8fafc] dark:bg-[#151f28] p-7 space-y-3 hover:shadow-lg hover:-translate-y-1 transition-all ${step.highlighted
                  ? "border border-[#5B8267]/50 dark:border-[#7da78c]/55 shadow-sm"
                  : "border border-slate-200 dark:border-slate-800"
                  }`}
              >
                <span className="block text-3xl font-extrabold text-[#5B8267] dark:text-[#b5dec0]">
                  {step.number}
                </span>
                <h3 className="text-xl font-bold text-[#2D3436] dark:text-white">
                  {step.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== SECTION 3: INTERACTIVE SUBTITLE DEMO ==================== */}
      <LandingInteractiveDemo
        sentenceIdx={demoSentenceIdx}
        tokenIdx={demoTokenIdx}
        onSelectSentence={handleSelectSentence}
        onSelectToken={setDemoTokenIdx}
        onOpenImportModal={() => setImportOpen(true)}
        onSaveWord={handleSaveWord}
      />

      {/* ==================== SECTION 3.5: SHADOWING PRACTICE ==================== */}
      <LandingShadowingSection />

      {/* ==================== SECTION 4: SMART REVIEW ==================== */}
      <LandingReviewSection
        savedCount={savedWordCount}
        onReplayContext={handleReplayContext}
      />

      {/* ==================== SECTION 5: REAL-LIFE JAPANESE CONTEXTS ==================== */}
      <section
        id="contexts"
        className="bg-white dark:bg-[#0e161e] py-20 lg:py-24 border-t border-slate-200/80 dark:border-slate-800/80 overflow-hidden"
      >
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8">
          <div
            data-landing-motion="blur"
            className="text-center max-w-xl mx-auto mb-12 space-y-2"
          >
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#2D3436] dark:text-white">
              Hiểu đúng{" "}
              <span className="italic font-semibold text-[#5B8267] dark:text-[#b5dec0]">
                tiếng Nhật đời thực
              </span>
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              AI tự nhận diện tiếng lóng đời sống, kính ngữ và cách diễn đạt tự
              nhiên trong từng tình huống giao tiếp.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {REAL_LIFE_CONTEXTS.map((card, idx) => (
              <div
                key={card.badge}
                data-landing-motion="scale"
                data-delay={String(idx * 120)}
                className="rounded-3xl bg-[#f8fafc] dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 p-6 space-y-4 hover:shadow-lg hover:-translate-y-1 transition-all"
              >
                <span className="inline-block px-3 py-1 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[11px] font-semibold text-[#3d654a] dark:text-[#b5dec0]">
                  {card.badge}
                </span>
                <p className="font-japanese text-lg font-bold text-[#2D3436] dark:text-white">
                  {card.quote}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  <strong className="text-[#2D3436] dark:text-slate-100">
                    Rakushu AI:{" "}
                  </strong>
                  {card.aiPrefix}
                  <em className="not-italic font-semibold text-[#3d654a] dark:text-[#b5dec0]">
                    {card.aiEmphasis}
                  </em>
                  {card.aiSuffix}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== SECTION 6: PRICING ==================== */}
      <LandingPricingSection />

      {/* ==================== SECTION 7: FOOTER ==================== */}
      <footer className="bg-[#090f14] text-slate-300 border-t border-[#5B8267]/30 py-12 sm:py-14">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/10">
            {/* Brand column */}
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <LogoIcon className="w-8 h-8" />
                <span className="font-extrabold text-2xl tracking-tight text-white">
                  Raku<span className="text-[#b5dec0]">shu</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-sm">
                Nền tảng học tiếng Nhật qua video phụ đề tương tác, giải thích
                ngữ cảnh tức thì, luyện nói nhại giọng và ôn tập thông minh.
              </p>
            </div>

            {/* Navigation links */}
            <div className="md:col-span-4 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-white">
                Khám phá
              </p>
              <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs sm:text-[13px] text-slate-300">
                <a
                  href="#steps"
                  className="hover:text-[#b5dec0] transition-colors"
                >
                  Cách hoạt động
                </a>
                <a
                  href="#interactive-demo"
                  className="hover:text-[#b5dec0] transition-colors"
                >
                  Demo tương tác
                </a>
                <a
                  href="#shadowing"
                  className="hover:text-[#b5dec0] transition-colors"
                >
                  Luyện nói nhại giọng
                </a>
                <a
                  href="#smart-review"
                  className="hover:text-[#b5dec0] transition-colors"
                >
                  Ôn tập thông minh
                </a>
                <a
                  href="#contexts"
                  className="hover:text-[#b5dec0] transition-colors"
                >
                  Tiếng Nhật đời thực
                </a>
                <a
                  href="#pricing"
                  className="hover:text-[#b5dec0] transition-colors"
                >
                  Gói học
                </a>
              </div>
            </div>

            {/* Account & Info */}
            <div className="md:col-span-3 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-white">
                Tài khoản & Dự án
              </p>
              <div className="flex flex-col gap-2.5 text-xs sm:text-[13px] text-slate-300 items-start">
                <Link
                  href="/login"
                  className="hover:text-[#b5dec0] transition-colors"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/register"
                  className="hover:text-[#b5dec0] transition-colors"
                >
                  Tạo tài khoản miễn phí
                </Link>
                <button
                  type="button"
                  onClick={() => setAboutOpen(true)}
                  className="hover:text-[#b5dec0] transition-colors"
                >
                  Về dự án Rakushu
                </button>
              </div>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 pr-0 sm:pr-14">
            <p>© 2026 Rakushu • 楽習. Học tiếng Nhật qua từng thước phim.</p>
            <a
              href="#hero"
              className="text-slate-300 hover:text-[#b5dec0] transition-colors font-medium shrink-0"
            >
              Lên đầu trang ↑
            </a>
          </div>
        </div>
      </footer>

      {/* ==================== MODALS ==================== */}
      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <VideoImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onSubmitVideo={handleSubmitVideoImport}
      />
    </div>
  );
}
