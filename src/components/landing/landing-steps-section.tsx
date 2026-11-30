"use client";

import { Play, RotateCcw, Volume2 } from "lucide-react";
import { HOW_IT_WORKS_STEPS } from "./landing-data";

function StepOneDiagram() {
  return (
    <div
      aria-hidden="true"
      className="relative h-40 rounded-2xl overflow-hidden bg-slate-900 border border-slate-200/60 dark:border-slate-700/70 p-3 flex flex-col justify-between select-none"
    >
      {/* Background video scene */}
      <img
        src="https://images.unsplash.com/photo-1542051841857-5f90071e7989?auto=format&fit=crop&w=640&q=75"
        alt=""
        loading="lazy"
        className="absolute inset-0 w-full h-full object-cover opacity-45 group-hover:scale-105 transition-transform duration-700"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/55 to-slate-950/45" />

      {/* Top micro bar: video link chip + play indicator */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/10 text-[10px] font-medium text-slate-200">
          <Play className="w-2.5 h-2.5 text-[#b5dec0] fill-current" />
          <span>Video · 00:14</span>
        </span>
        <span className="landing-float-slow inline-flex items-center px-2.5 py-1 rounded-full bg-[#5B8267]/90 text-white text-[10px] font-semibold shadow-md">
          <span>Đi dạo nhé</span>
        </span>
      </div>

      {/* Bottom subtitle bar with highlighted clickable token */}
      <div className="relative z-10 space-y-1.5">
        <div className="inline-flex flex-wrap items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/15 font-japanese text-xs text-white">
          <span className="text-slate-300">渋谷を</span>
          <span className="relative px-1.5 py-0.5 rounded-lg bg-[#5B8267] text-white font-bold shadow-sm">
            <ruby>
              散歩<rt className="text-[8px] text-[#e4f5ea]">さんぽ</rt>
            </ruby>
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#b5dec0] animate-ping" />
          </span>
          <span className="text-slate-300">しましょうか</span>
        </div>
        <div className="h-1 w-full rounded-full bg-white/15 overflow-hidden">
          <div className="h-full w-2/3 rounded-full bg-[#7da78c] group-hover:w-4/5 transition-all duration-700" />
        </div>
      </div>
    </div>
  );
}

function StepTwoDiagram() {
  return (
    <div
      aria-hidden="true"
      className="relative h-40 rounded-2xl overflow-hidden bg-gradient-to-br from-[#eef4f0] to-[#e3ede6] dark:from-slate-950 dark:to-slate-900 border border-[#5B8267]/20 dark:border-slate-700/70 p-3 flex flex-col justify-between select-none"
    >
      {/* Stacked background card */}
      <div className="relative flex-1 flex items-center justify-center pt-1">
        <div className="absolute inset-x-4 top-2 bottom-1 rounded-xl bg-white/60 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/60 rotate-2 group-hover:rotate-3 transition-transform duration-500" />

        {/* Front scene flashcard */}
        <div className="relative w-full rounded-xl bg-white dark:bg-slate-800 border border-[#5B8267]/30 dark:border-[#7da78c]/40 shadow-sm p-2.5 flex items-center gap-2.5 group-hover:-translate-y-0.5 transition-transform duration-500">
          <div className="relative w-16 h-12 rounded-lg overflow-hidden shrink-0 bg-slate-900">
            <img
              src="https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=300&q=70"
              alt=""
              loading="lazy"
              className="w-full h-full object-cover opacity-85"
            />
            <span className="absolute bottom-1 left-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-950/80 text-[8px] font-semibold text-white">
              <Volume2 className="w-2 h-2 text-[#b5dec0]" />
              4s
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-japanese text-sm font-bold text-[#2D3436] dark:text-white leading-tight">
              <ruby>
                喫茶店<rt className="text-[8px] text-[#5B8267] dark:text-[#b5dec0]">きっさてん</rt>
              </ruby>
            </p>
            <p className="text-[11px] font-medium text-[#3d654a] dark:text-[#b5dec0] truncate">
              Quán cà phê cổ
            </p>
          </div>
          <span className="w-6 h-6 rounded-full bg-[#5B8267]/15 dark:bg-[#5B8267]/30 text-[#3d654a] dark:text-[#b5dec0] flex items-center justify-center shrink-0">
            <RotateCcw className="w-3 h-3 group-hover:-rotate-45 transition-transform duration-500" />
          </span>
        </div>
      </div>

      {/* Spaced review timeline */}
      <div className="relative z-10 flex items-center justify-between gap-1.5 pt-2">
        {[
          { label: "1 ngày", active: false },
          { label: "4 ngày", active: true },
          { label: "9 ngày", active: false },
        ].map((item) => (
          <div
            key={item.label}
            className={`flex-1 py-1 px-2 rounded-lg text-center text-[10px] font-semibold border transition-colors ${
              item.active
                ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs"
                : "bg-white/80 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700"
            }`}
          >
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}

const SAMPLE_BARS = [14, 24, 18, 28, 20, 26, 16, 22, 15, 25];
const USER_BARS = [12, 22, 17, 26, 21, 24, 15, 21, 16, 23];

function StepThreeDiagram() {
  return (
    <div
      aria-hidden="true"
      className="relative h-40 rounded-2xl overflow-hidden bg-gradient-to-br from-[#eef4f0] to-[#e5eff6] dark:from-slate-950 dark:to-slate-900 border border-slate-200/80 dark:border-slate-700/70 p-3 flex flex-col justify-between select-none"
    >
      {/* Header label */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
          So khớp nhịp & ngữ điệu
        </span>
      </div>

      {/* Native vs User waveform tracks */}
      <div className="space-y-2 my-auto py-1">
        <div className="flex items-center gap-2 rounded-xl bg-white/85 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 px-2.5 py-1.5">
          <span className="w-12 text-[10px] font-semibold text-[#3d654a] dark:text-[#b5dec0] shrink-0">
            Mẫu
          </span>
          <div className="flex items-center justify-between gap-1 flex-1 h-6">
            {SAMPLE_BARS.map((h, i) => (
              <span
                key={i}
                className="landing-ambient-wave-bar w-1.5 rounded-full bg-[#5B8267] dark:bg-[#7da78c]"
                style={{
                  height: `${h}px`,
                  animationDelay: `${i * 95}ms`,
                }}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-white/85 dark:bg-slate-900 border border-[#2E90D9]/30 dark:border-sky-500/35 px-2.5 py-1.5">
          <span className="w-12 text-[10px] font-semibold text-[#2E90D9] dark:text-sky-400 shrink-0">
            Bạn
          </span>
          <div className="flex items-center justify-between gap-1 flex-1 h-6">
            {USER_BARS.map((h, i) => (
              <span
                key={i}
                className="landing-ambient-wave-bar w-1.5 rounded-full bg-[#2E90D9] dark:bg-sky-400"
                style={{
                  height: `${h}px`,
                  animationDelay: `${i * 95 + 140}ms`,
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Mini criteria pills */}
      <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-300 font-medium">
        <span>Phát âm 94%</span>
        <span>•</span>
        <span>Đầy đủ từ 95%</span>
        <span>•</span>
        <span>Ngữ điệu 89%</span>
      </div>
    </div>
  );
}

const STEP_DIAGRAMS = [StepOneDiagram, StepTwoDiagram, StepThreeDiagram];

export function LandingStepsSection() {
  return (
    <section
      id="steps"
      className="bg-white dark:bg-slate-950 py-20 lg:py-24 border-t border-slate-200/80 dark:border-slate-800/80 overflow-hidden"
    >
      <div className="max-w-[1140px] mx-auto px-5 sm:px-8">
        <div data-landing-motion="blur" className="text-center mb-14">
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#2D3436] dark:text-white">
            Ba bước để{" "}
            <span className="italic font-semibold text-[#5B8267] dark:text-[#b5dec0]">
              hiểu trọn video Nhật
            </span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {HOW_IT_WORKS_STEPS.map((step, idx) => {
            const Diagram = STEP_DIAGRAMS[idx] ?? StepOneDiagram;
            return (
              <div
                key={step.number}
                data-landing-motion="up"
                data-delay={String(idx * 120)}
                className={`group rounded-3xl bg-[#f8fafc] dark:bg-slate-900 p-6 sm:p-7 flex flex-col gap-5 hover:shadow-lg hover:-translate-y-1 transition-all ${
                  step.highlighted
                    ? "border border-[#5B8267]/50 dark:border-[#7da78c]/55 shadow-sm"
                    : "border border-slate-200 dark:border-slate-800"
                }`}
              >
                <Diagram />

                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl font-extrabold text-[#5B8267] dark:text-[#b5dec0] leading-none">
                      {step.number}
                    </span>
                    <span className="h-[1px] flex-1 bg-slate-200 dark:bg-slate-800" />
                  </div>
                  <h3 className="text-xl font-bold text-[#2D3436] dark:text-white">
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
