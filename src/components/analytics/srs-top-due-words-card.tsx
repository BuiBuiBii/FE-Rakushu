"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Flame, ArrowRight, CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SrsDueWordItem {
  id: string;
  expression: string;
  reading: string;
  meaning: string;
  level: string;
  dueTag: string;
  priorityType: "overdue" | "today" | "leech" | "learning";
  overdueDays?: number;
  targetDayIndex?: number;
}

/**
 * Danh sách từ vựng quá hạn khẩn cấp (luôn được đẩy lên đầu ở mọi ngày nếu chưa ôn tập)
 * Sắp xếp giảm dần theo số ngày quá hạn (3 ngày -> 2 ngày -> 1 ngày)
 */
const OVERDUE_SRS_WORDS: SrsDueWordItem[] = [
  {
    id: "30000000-0000-0000-0000-000000000030",
    expression: "お土産",
    reading: "おみやげ",
    meaning: "Quà tặng, quà lưu niệm",
    level: "N3",
    dueTag: "Quá hạn 3 ngày",
    priorityType: "overdue",
    overdueDays: 3,
  },
  {
    id: "30000000-0000-0000-0000-000000000006",
    expression: "お疲れさまでした",
    reading: "おつかれさまでした",
    meaning: "Anh/chị đã vất vả rồi",
    level: "N4",
    dueTag: "Quá hạn 2 ngày",
    priorityType: "overdue",
    overdueDays: 2,
  },
  {
    id: "289613ab-8872-48ff-9582-ccb858a34237",
    expression: "お客様",
    reading: "おきゃくさま",
    meaning: "Quý khách, khách hàng",
    level: "N4",
    dueTag: "Quá hạn 1 ngày",
    priorityType: "overdue",
    overdueDays: 1,
  },
];

/**
 * Kho từ vựng tới hạn phân bổ theo 14 ngày tới trong tương lai
 */
const FORECAST_DAY_WORDS: Record<number, SrsDueWordItem[]> = {
  // Ngày 0: Hôm nay
  0: [
    {
      id: "30000000-0000-0000-0000-000000000047",
      expression: "お気に入り",
      reading: "おきにいり",
      meaning: "Mục yêu thích",
      level: "N3",
      dueTag: "Tới hạn hôm nay",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000018",
      expression: "会議",
      reading: "かいぎ",
      meaning: "Cuộc họp, hội nghị",
      level: "N4",
      dueTag: "Tới hạn hôm nay",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "b27eb90e-1f4c-4479-a7c5-57fbcf6a6634",
      expression: "IT",
      reading: "アイティー",
      meaning: "Công nghệ thông tin",
      level: "N3",
      dueTag: "Tới hạn hôm nay",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000015",
      expression: "状況を教える",
      reading: "じょうきょうをおしえる",
      meaning: "Cho biết tình hình",
      level: "N3",
      dueTag: "Cần rèn luyện",
      priorityType: "leech",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000057",
      expression: "専用",
      reading: "せんよう",
      meaning: "Chuyên dụng, dành riêng",
      level: "N3",
      dueTag: "Tới hạn hôm nay",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000058",
      expression: "スケジュール",
      reading: "スケジュール",
      meaning: "Lịch trình, kế hoạch thời gian",
      level: "N4",
      dueTag: "Tới hạn hôm nay",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000059",
      expression: "目的",
      reading: "もくてき",
      meaning: "Mục đích, định hướng",
      level: "N4",
      dueTag: "Tới hạn hôm nay",
      priorityType: "today",
      overdueDays: 0,
    },
  ],
  // Ngày 1: Ngày mai
  1: [
    {
      id: "30000000-0000-0000-0000-000000000025",
      expression: "約束",
      reading: "やくそく",
      meaning: "Lời hứa, cuộc hẹn",
      level: "N4",
      dueTag: "Tới hạn ngày mai",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000041",
      expression: "代わりに",
      reading: "かわりに",
      meaning: "Bù lại, đổi lại ...",
      level: "N3",
      dueTag: "Tới hạn ngày mai",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000045",
      expression: "少なくとも",
      reading: "すくなくとも",
      meaning: "Ít nhất, tối thiểu",
      level: "N3",
      dueTag: "Tới hạn ngày mai",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000019",
      expression: "電話をかける",
      reading: "でんわをかける",
      meaning: "Gọi điện thoại",
      level: "N5",
      dueTag: "Tới hạn ngày mai",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000060",
      expression: "準備",
      reading: "じゅんび",
      meaning: "Chuẩn bị, sắp xếp trước",
      level: "N4",
      dueTag: "Tới hạn ngày mai",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000061",
      expression: "確認",
      reading: "かくにん",
      meaning: "Xác nhận, kiểm tra lại",
      level: "N3",
      dueTag: "Tới hạn ngày mai",
      priorityType: "today",
      overdueDays: 0,
    },
  ],
  // Ngày 2: Ngày kia
  2: [
    {
      id: "30000000-0000-0000-0000-000000000050",
      expression: "残業",
      reading: "ざんぎょう",
      meaning: "Làm thêm giờ",
      level: "N3",
      dueTag: "Tới hạn",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000051",
      expression: "締め切り",
      reading: "しめきり",
      meaning: "Hạn chót, deadline",
      level: "N3",
      dueTag: "Tới hạn",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000052",
      expression: "打ち合わせ",
      reading: "うちあわせ",
      meaning: "Cuộc họp sơ bộ, thảo luận",
      level: "N3",
      dueTag: "Tới hạn",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000053",
      expression: "ご案内",
      reading: "ごあんない",
      meaning: "Thông báo, hướng dẫn",
      level: "N4",
      dueTag: "Tới hạn",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000062",
      expression: "報告",
      reading: "ほうこく",
      meaning: "Báo cáo tiến độ",
      level: "N3",
      dueTag: "Tới hạn",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000063",
      expression: "相談",
      reading: "そうだん",
      meaning: "Thảo luận, trao đổi ý kiến",
      level: "N4",
      dueTag: "Tới hạn",
      priorityType: "today",
      overdueDays: 0,
    },
  ],
  // Ngày 3
  3: [
    {
      id: "30000000-0000-0000-0000-000000000054",
      expression: "契約",
      reading: "けいやく",
      meaning: "Hợp đồng, giao kèo",
      level: "N3",
      dueTag: "Tới hạn",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000055",
      expression: "提出",
      reading: "ていしゅつ",
      meaning: "Nộp bài, trình đơn",
      level: "N4",
      dueTag: "Tới hạn",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000056",
      expression: "連絡先",
      reading: "れんらくさき",
      meaning: "Địa chỉ liên lạc",
      level: "N4",
      dueTag: "Tới hạn",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000064",
      expression: "資料",
      reading: "しりょう",
      meaning: "Tài liệu, hồ sơ tham khảo",
      level: "N3",
      dueTag: "Tới hạn",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000065",
      expression: "検討",
      reading: "けんとう",
      meaning: "Cân nhắc, xem xét kỹ lưỡng",
      level: "N3",
      dueTag: "Tới hạn",
      priorityType: "today",
      overdueDays: 0,
    },
    {
      id: "30000000-0000-0000-0000-000000000066",
      expression: "対応",
      reading: "たいおう",
      meaning: "Xử lý, ứng phó tình huống",
      level: "N3",
      dueTag: "Tới hạn",
      priorityType: "today",
      overdueDays: 0,
    },
  ],
};

/**
 * Thuật toán Sắp xếp ưu tiên:
 * 1. TỚI HẠN (today / tới hạn ngày đó) lên hàng đầu.
 * 2. QUÁ HẠN (overdue) xếp tiếp theo (thẻ quá hạn nhiều ngày hơn xếp trước).
 * 3. CẦN RÈN LUYỆN / KHÓ NHỚ (leech / learning) xếp sau.
 */
export function sortDueWords(items: SrsDueWordItem[]): SrsDueWordItem[] {
  return [...items].sort((a, b) => {
    // 1. Tới hạn lên trước
    const aIsToday = a.priorityType === "today";
    const bIsToday = b.priorityType === "today";

    if (aIsToday && !bIsToday) return -1;
    if (!aIsToday && bIsToday) return 1;

    // 2. Quá hạn xếp tiếp sau tới hạn
    const aIsOverdue = a.priorityType === "overdue";
    const bIsOverdue = b.priorityType === "overdue";

    if (aIsOverdue && !bIsOverdue) return -1;
    if (!aIsOverdue && bIsOverdue) return 1;

    // Cùng là quá hạn: số ngày quá hạn nhiều hơn lên trước
    if (aIsOverdue && bIsOverdue) {
      return (b.overdueDays ?? 1) - (a.overdueDays ?? 1);
    }

    // 3. Leech / khó nhớ lên trước
    const aIsLeech = a.priorityType === "leech";
    const bIsLeech = b.priorityType === "leech";
    if (aIsLeech && !bIsLeech) return -1;
    if (!aIsLeech && bIsLeech) return 1;

    return 0;
  });
}

function formatDayLabel(dayIndex: number, isoDate?: string): string {
  if (dayIndex === 0) return "Hôm nay";
  if (dayIndex === 1) return "Ngày mai";
  if (!isoDate) return `Ngày +${dayIndex}`;
  const parts = isoDate.split("-");
  if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
  return isoDate;
}

interface SrsTopDueWordsCardProps {
  words?: SrsDueWordItem[];
  totalDueCount?: number;
  selectedForecastDate?: string;
  selectedForecastIndex?: number;
}

export function SrsTopDueWordsCard({
  words,
  totalDueCount,
  selectedForecastDate,
  selectedForecastIndex = 0,
}: SrsTopDueWordsCardProps) {
  // Lấy danh sách từ của ngày được chọn và áp dụng chuẩn thuật toán: Quá hạn -> Tới hạn
  const displayWords = useMemo(() => {
    if (words && words.length > 0) {
      return sortDueWords(words);
    }

    // Lấy nhóm từ tới hạn của ngày được chọn (mặc định lấy ngày 0 nếu chưa có cấu hình riêng)
    const targetDayItems =
      FORECAST_DAY_WORDS[selectedForecastIndex] ||
      FORECAST_DAY_WORDS[selectedForecastIndex % 4] ||
      FORECAST_DAY_WORDS[0];

    // Kết hợp từ Quá hạn + Từ tới hạn của ngày đó
    const combined = [...OVERDUE_SRS_WORDS, ...targetDayItems];

    // Sắp xếp đúng theo yêu cầu: Quá hạn xếp trước -> Tới hạn xếp sau
    return sortDueWords(combined);
  }, [words, selectedForecastIndex]);

  const currentDayLabel = formatDayLabel(selectedForecastIndex, selectedForecastDate);

  return (
    <div className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 h-full flex flex-col justify-between gap-4 shadow-xs">
      <div className="space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400 fill-current shrink-0" />
            <h3 className="text-sm font-bold text-[#2D3436] dark:text-slate-100">
              Top 8 từ cần ôn tập
            </h3>
          </div>

          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300/70 dark:border-amber-800 shrink-0">
            {typeof totalDueCount === "number" && totalDueCount > 0
              ? `${currentDayLabel}: ${totalDueCount} thẻ`
              : `${currentDayLabel}`}
          </span>
        </div>

        {/* Danh sách từ cần ôn (Luôn sắp xếp Quá hạn trước, Tới hạn sau) */}
        {displayWords.length === 0 ? (
          <div className="h-[280px] flex flex-col items-center justify-center text-center p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400">
            <p className="text-xs">Không có từ vựng nào cần ôn vào ngày này</p>
          </div>
        ) : (
          <div className="space-y-2">
            {displayWords.slice(0, 8).map((item, idx) => (
              <Link
                key={item.id || idx}
                href={`/srs?search=${encodeURIComponent(item.expression)}`}
                title={`Bấm để mở "${item.expression}" trong Sổ tay SRS`}
                className="h-[54px] px-3 rounded-xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-700 hover:bg-amber-50/40 dark:hover:bg-amber-950/20 transition-all flex items-center justify-between gap-2.5 group cursor-pointer shadow-2xs"
              >
                {/* Số thứ tự 1-8 & Từ vựng */}
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span
                    className={cn(
                      "w-5.5 h-5.5 rounded-full flex items-center justify-center text-[10.5px] font-extrabold shrink-0",
                      item.priorityType === "overdue"
                        ? "bg-rose-500/20 text-rose-700 dark:text-rose-300"
                        : item.priorityType === "today"
                        ? "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                        : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                    )}
                  >
                    {idx + 1}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-bold text-sm text-slate-900 dark:text-white font-japanese truncate leading-tight group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors">
                        {item.expression}
                      </span>
                      {item.reading && (
                        <span className="text-xs text-slate-400 font-japanese truncate leading-tight shrink-1">
                          ({item.reading})
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate leading-tight mt-0.5">
                      {item.meaning}
                    </p>
                  </div>
                </div>

                {/* Tag trạng thái đến hạn */}
                <span
                  className={cn(
                    "px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 tabular-nums whitespace-nowrap",
                    item.priorityType === "overdue"
                      ? "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-900/50"
                      : item.priorityType === "today"
                      ? "bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700"
                      : "bg-orange-100 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800"
                  )}
                >
                  {item.dueTag}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Footer & Nút CTA */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
        <Link
          href="/srs"
          className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#5B8267] hover:bg-[#476852] text-white font-bold text-xs transition-colors shadow-xs shrink-0"
        >
          <span>Vào ôn ngay</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
