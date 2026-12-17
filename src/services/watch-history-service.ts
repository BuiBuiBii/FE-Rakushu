/**
 * Video Watch History & Learning Units Tracking Service
 * Triết lý: "Xem đến đâu - Chạm từ vựng đến đó"
 *
 * Chỉ ghi nhận một LearningUnit là "Đã gặp" (Encountered) khi mốc thời gian xuất hiện
 * của câu thoại chứa từ đó ([StartTime, EndTime]) giao cắt với dải thời gian mà người
 * học thực tế phát video trên màn hình (Continuous Playback Intervals).
 */

export interface WatchInterval {
  start: number; // in seconds
  end: number;   // in seconds
}

export interface WatchHistoryLearningUnitOccurrence {
  learningUnitId: string;
  startTime: number;
  endTime: number;
  cueText: string;
  isEncountered: boolean;
  encounterCount: number;
  rawPlaybackCount: number;
}

export interface HistoryLearningUnit {
  id: string;
  knowledgeMeaningId?: string;
  savedItemId?: string;
  expression: string;
  reading?: string;
  meaningVi: string;
  japaneseMeaning?: string;
  jlptLevel?: "N5" | "N4" | "N3" | "N2" | "N1" | string;
  pos?: string; // Loại từ: Danh từ, Động từ, Ngữ pháp, Thành ngữ,...
  startTime: number; // in seconds
  endTime: number;   // in seconds
  cueText: string;   // Câu thoại ngữ cảnh chứa từ
  isEncountered: boolean;
  encounterCount?: number; // Số lần đã tiếp xúc/nghe câu thoại này (Encounter Count)
  rawPlaybackCount?: number; // Tổng số lần phát thô (Raw Playback Count)
  encounteredAtInterval?: WatchInterval;
  isSavedToFlashcard?: boolean;
  occurrenceCount?: number;
  encounteredOccurrenceCount?: number;
  occurrences?: WatchHistoryLearningUnitOccurrence[];
}

export interface WatchedVideoHistoryItem {
  videoId: string;
  slug?: string;
  title: string;
  japaneseTitle?: string;
  thumbnail: string;
  duration: number; // in seconds
  durationFormatted: string; // "15:00"
  seriesId?: string;
  seriesTitle?: string;
  categoryName?: string;
  lastWatchedAt: string; // ISO String
  lastWatchedAtFormatted: string; // "15 phút trước", "Hôm nay",...
  lastPosition: number; // in seconds
  watchedIntervals: WatchInterval[]; // Dải các khoảng thời gian đã phát thực tế
  effectiveWatchDuration: number; // Tổng thời lượng đã xem thực (không tính tua nhảy cóc)
  watchCoveragePercent: number; // 0 - 100%
  totalLearningUnitsCount: number;
  encounteredUnitsCount: number;
  absorptionRatePercent: number; // Tỷ lệ chạm từ vựng (0 - 100%)
  learningUnits: HistoryLearningUnit[];
}

const STORAGE_KEY = "rakushu_video_watch_history_v4";

/**
 * Gộp các khoảng thời gian giao cắt hoặc liền kề thành dải khoảng rời rạc
 */
export function mergeIntervals(intervals: WatchInterval[]): WatchInterval[] {
  if (!intervals || intervals.length === 0) return [];

  // Chuẩn hóa và sắp xếp tăng dần theo start
  const sorted = [...intervals]
    .map((iv) => ({
      start: Math.max(0, Math.min(iv.start, iv.end)),
      end: Math.max(0, Math.max(iv.start, iv.end)),
    }))
    .filter((iv) => iv.end > iv.start)
    .sort((a, b) => a.start - b.start);

  if (sorted.length === 0) return [];

  const merged: WatchInterval[] = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i];
    const prev = merged[merged.length - 1];

    // Cho phép dung sai 1.0 giây để nối các lần pause/play liền nhau
    if (current.start <= prev.end + 1.0) {
      prev.end = Math.max(prev.end, current.end);
    } else {
      merged.push({ ...current });
    }
  }

  return merged;
}

/**
 * Tính tổng thời lượng phát thực tế từ các khoảng đã gộp
 */
export function calculateEffectiveDuration(intervals: WatchInterval[]): number {
  const merged = mergeIntervals(intervals);
  return merged.reduce((total, iv) => total + (iv.end - iv.start), 0);
}

/**
 * Kiểm tra xem một mốc câu thoại [cueStart, cueEnd] có giao cắt với bất kỳ dải thời gian xem nào không
 * Điều kiện giao cắt: max(cueStart, w.start) < min(cueEnd, w.end)
 */
export function checkIntervalIntersection(
  cueStart: number,
  cueEnd: number,
  intervals: WatchInterval[]
): { isIntersected: boolean; interval?: WatchInterval } {
  const merged = mergeIntervals(intervals);
  const effectiveEnd = cueEnd > cueStart ? cueEnd : cueStart + 3;

  for (const iv of merged) {
    const overlapStart = Math.max(cueStart, iv.start);
    const overlapEnd = Math.min(effectiveEnd, iv.end);
    if (overlapStart < overlapEnd) {
      return { isIntersected: true, interval: iv };
    }
  }

  return { isIntersected: false };
}

/**
 * Định dạng số giây sang dạng MM:SS hoặc HH:MM:SS
 */
export function formatTimeSeconds(seconds: number): string {
  if (!seconds || isNaN(seconds) || seconds < 0) return "00:00";
  const totalSecs = Math.floor(seconds);
  const hrs = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;

  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// DỮ LIỆU MẪU MOCK CHUẨN XÁC THEO TRIẾT LÝ "XEM ĐẾN ĐÂU - CHẠM TỪ VỰNG ĐẾN ĐÓ"
// ─────────────────────────────────────────────────────────────────────────────

function createRealisticUnits(
  videoId: string,
  totalCount: number,
  duration: number,
  patterns: Array<{
    exp: string;
    reading?: string;
    meaning: string;
    level: "N5" | "N4" | "N3" | "N2" | "N1";
    pos: string;
    cue: string;
  }>
): HistoryLearningUnit[] {
  const units: HistoryLearningUnit[] = [];
  const timeStep = duration / (totalCount + 2);

  for (let i = 0; i < totalCount; i++) {
    const base = patterns[i % patterns.length];
    const startTime = Math.round((i + 1) * timeStep * 10) / 10;
    const endTime = Math.round((startTime + 3.5 + (i % 3)) * 10) / 10;

    units.push({
      id: `${videoId}-lu-${i + 1}`,
      expression: base.exp,
      reading: base.reading,
      meaningVi: base.meaning,
      jlptLevel: base.level,
      pos: base.pos,
      startTime,
      endTime,
      cueText: base.cue,
      isEncountered: false,
      encounterCount: 0,
      isSavedToFlashcard: i === 0 || i === 2,
    });
  }

  return units;
}

const BUSINESS_PATTERNS = [
  { exp: "初回訪問", reading: "しょかいほうもん", meaning: "Lần đầu đến thăm, gặp gỡ đối tác", level: "N3" as const, pos: "Danh từ", cue: "第1課 初回訪問のあいさつ。" },
  { exp: "ご挨拶", reading: "ごあいさつ", meaning: "Lời chào hỏi, diện kiến", level: "N5" as const, pos: "Danh từ", cue: "本日はご挨拶に伺いました。" },
  { exp: "名刺交換", reading: "めいしこうかん", meaning: "Nghi thức trao đổi danh thiếp", level: "N3" as const, pos: "Danh từ", cue: "それでは名刺交換をさせていただきます。" },
  { exp: "頂戴いたします", reading: "ちょうだいいたします", meaning: "Tôi xin phép nhận (Khiêm nhường ngữ)", level: "N2" as const, pos: "Động từ", cue: "お名刺を頂戴いたします。" },
  { exp: "恐れ入ります", reading: "おそれいります", meaning: "Tôi xin thứ lỗi / Cảm phiền anh/chị", level: "N2" as const, pos: "Thành ngữ", cue: "恐れ入りますが、少々お待ちいただけますか。" },
  { exp: "プロジェクト体制", reading: "プロジェクトたいせい", meaning: "Cơ cấu tổ chức nhân sự dự án", level: "N3" as const, pos: "Cụm danh từ", cue: "本プロジェクトの体制についてご説明いたします。" },
  { exp: "責任者", reading: "せきにんしゃ", meaning: "Người chịu trách nhiệm chính", level: "N3" as const, pos: "Danh từ", cue: "私が開発側の責任者の小牧でございます。" },
  { exp: "キックオフミーティング", reading: "キックオフミーティング", meaning: "Cuộc họp khởi động dự án", level: "N3" as const, pos: "Thuật ngữ IT", cue: "本日のキックオフミーティングの目的一覧です。" },
  { exp: "アジェンダ", reading: "アジェンダ", meaning: "Chương trình nghị sự cuộc họp", level: "N3" as const, pos: "Từ mượn Katakana", cue: "本日のアジェンダは以下の3点となります。" },
  { exp: "要件定義", reading: "ようけんていぎ", meaning: "Đặc tả yêu cầu hệ thống", level: "N2" as const, pos: "Thuật ngữ IT", cue: "来週より要件定義のフェーズに入ります。" },
  { exp: "進捗状況", reading: "しんちょくじょうきょう", meaning: "Tình hình tiến độ công việc", level: "N2" as const, pos: "Cụm danh từ", cue: "毎週の進捗状況を定例会で報告いたします。" },
  { exp: "課題管理表", reading: "かだいかんりひょう", meaning: "Bảng quản lý các vấn đề phát sinh (Issue List)", level: "N2" as const, pos: "Thuật ngữ IT", cue: "課題管理表に起票の上、共有願います。" },
  { exp: "共通認識", reading: "きょうつうにんしき", meaning: "Sự thấu hiểu chung, đồng thuận (Align)", level: "N2" as const, pos: "Danh từ", cue: "双方で共通認識を持つことが肝要です。" },
  { exp: "マイルストーン", reading: "マイルストーン", meaning: "Cột mốc quan trọng của dự án", level: "N3" as const, pos: "Thuật ngữ IT", cue: "第1フェーズのマイルストーンは来月末です。" },
  { exp: "工数見積もり", reading: "こうすうみつもり", meaning: "Ước tính công số (Man-month/Man-hour)", level: "N2" as const, pos: "Thuật ngữ IT", cue: "機能追加に伴う工数見積もりを提出しました。" },
  { exp: "仕様変更", reading: "しようへんこう", meaning: "Thay đổi đặc tả yêu cầu", level: "N2" as const, pos: "Thuật ngữ IT", cue: "仕様変更が発生した場合は即座に相談します。" },
  { exp: "質疑応答", reading: "しつぎおうとう", meaning: "Phiên hỏi đáp Q&A", level: "N2" as const, pos: "Danh từ", cue: "最後に質疑応答の時間を設けております。" },
  { exp: "受け入れテスト", reading: "うけいれテスト", meaning: "Kiểm thử nghiệm thu (UAT)", level: "N2" as const, pos: "Thuật ngữ IT", cue: "リリース前に受け入れテストを実施いたします。" },
  { exp: "納品期日", reading: "のうひんきじつ", meaning: "Hạn chót bàn giao sản phẩm", level: "N3" as const, pos: "Danh từ", cue: "納品期日に間に合うよう調整いたします。" },
  { exp: "よろしくお願いいたします", reading: "よろしくおねがいいたします", meaning: "Rất mong nhận được sự giúp đỡ, hợp tác", level: "N4" as const, pos: "Kính ngữ", cue: "今後ともどうぞよろしくお願いいたします。" },
];

export const MOCK_WATCH_HISTORY: WatchedVideoHistoryItem[] = [
  // ── 0. Video: Kịch bản XEM LẶP LẠI NHIỀU LẦN (Loop / Replay đoạn khó 01:00 - 01:15 ba lần) ──
  // Thuật toán Interval Union: gộp khoảng xem không bị trùng lặp thời lượng (vẫn chỉ tính 15 giây xem thực tế vào tiến độ).
  // Tuy nhiên, các LearningUnit trong đoạn 01:00 - 01:15 sẽ được tăng EncounterCount = 3 (tiếp xúc 3 lần trong ngữ cảnh).
  (() => {
    const videoId = "52000000-0000-0000-0000-000000000006";
    const duration = 900; // 15:00
    // Lịch sử phát thực tế: Xem [0, 60], rồi nghe lặp lại 3 lần [60, 75], rồi xem tiếp [75, 95]
    const rawPlayIntervals: WatchInterval[] = [
      { start: 0, end: 60 },   // Lần 1: Xem 00:00 - 01:00 (60s)
      { start: 60, end: 75 },  // Lần 1: Đoạn khó đàm phán 01:00 - 01:15
      { start: 60, end: 75 },  // Replay lần 2: Tua lại nghe tiếp câu khó
      { start: 60, end: 75 },  // Replay lần 3: Nghe lặp lại câu khó lần 3
      { start: 75, end: 95 },  // Lần 1: Xem tiếp 01:15 - 01:35
    ];

    // Thuật toán Interval Union: Gộp các khoảng giao cắt/trùng lặp -> [[0, 95]]
    const mergedIntervals = mergeIntervals(rawPlayIntervals);
    // effectiveWatch: chỉ tính 95s (15s của đoạn lặp không bị cộng dồn thành 45s)
    const effectiveWatch = calculateEffectiveDuration(mergedIntervals);

    const patterns = [
      { exp: "価格交渉", reading: "かかくこうしょう", meaning: "Đàm phán thương lượng đơn giá", level: "N2" as const, pos: "Danh từ", cue: "単価に関する価格交渉についてお伺いします。" },
      { exp: "妥協点", reading: "だきょうてん", meaning: "Điểm thỏa hiệp, giải pháp dung hòa đôi bên", level: "N1" as const, pos: "Danh từ", cue: "双方が納得できる妥協点を見出しましょう。" },
      { exp: "歩み寄る", reading: "あゆみよる", meaning: "Nhượng bộ lẫn nhau để đạt thỏa thuận", level: "N1" as const, pos: "Động từ", cue: "お互いに一歩ずつ歩み寄ることが必要です。" },
      { exp: "契約締結", reading: "けいやくていけつ", meaning: "Ký kết hợp đồng chính thức", level: "N2" as const, pos: "Danh từ", cue: "合意に至れば来週中にも契約締結となります。" },
      ...BUSINESS_PATTERNS,
    ];

    const units = createRealisticUnits(videoId, 48, duration, patterns);

    // Gán mốc cụ thể cho đoạn mở đầu & đoạn lặp lại 01:00 - 01:15 (60s - 75s)
    units[0].startTime = 15;
    units[0].endTime = 22;
    units[0].expression = "事前協議";
    units[0].reading = "じぜんきょうぎ";
    units[0].meaningVi = "Cuộc thảo luận, trao đổi sơ bộ";
    units[0].jlptLevel = "N3";
    units[0].cueText = "事前の協議に基づきご提案いたします。";

    units[1].startTime = 35;
    units[1].endTime = 42;
    units[1].expression = "見積内訳";
    units[1].reading = "みつもりうちわけ";
    units[1].meaningVi = "Bảng diễn giải chi tiết dự toán chi phí";
    units[1].jlptLevel = "N2";
    units[1].cueText = "こちらが見積内訳の詳細資料となります。";

    // ── 3 LearningUnits đặc biệt trong đoạn khó 01:00 - 01:15 (lặp lại 3 lần: EncounterCount = 3) ──
    units[2].startTime = 61.5;
    units[2].endTime = 66.5;
    units[2].expression = "価格交渉";
    units[2].reading = "かかくこうしょう";
    units[2].meaningVi = "Đàm phán thương lượng đơn giá";
    units[2].jlptLevel = "N2";
    units[2].pos = "Danh từ";
    units[2].cueText = "単価に関する価格交渉についてお伺いします。";

    units[3].startTime = 67.0;
    units[3].endTime = 71.5;
    units[3].expression = "妥協点";
    units[3].reading = "だきょうてん";
    units[3].meaningVi = "Điểm thỏa hiệp, giải pháp dung hòa đôi bên";
    units[3].jlptLevel = "N1";
    units[3].pos = "Danh từ";
    units[3].cueText = "双方が納得できる妥協点を見出しましょう。";

    units[4].startTime = 71.0;
    units[4].endTime = 74.8;
    units[4].expression = "歩み寄る";
    units[4].reading = "あゆみよる";
    units[4].meaningVi = "Nhượng bộ lẫn nhau để đạt thỏa thuận";
    units[4].jlptLevel = "N1";
    units[4].pos = "Động từ";
    units[4].cueText = "お互いに一歩ずつ歩み寄ることが必要です。";

    units[5].startTime = 78.0;
    units[5].endTime = 85.0;
    units[5].expression = "契約締結";
    units[5].reading = "けいやくていけつ";
    units[5].meaningVi = "Ký kết hợp đồng chính thức";
    units[5].jlptLevel = "N2";
    units[5].pos = "Danh từ";
    units[5].cueText = "合意に至れば来週中にも契約締結となります。";

    // Tính toán giao cắt cho từng unit:
    units.forEach((u) => {
      let count = 0;
      let matchedInterval: WatchInterval | undefined;

      rawPlayIntervals.forEach((iv) => {
        const overlapStart = Math.max(u.startTime, iv.start);
        const overlapEnd = Math.min(u.endTime, iv.end);
        if (overlapStart < overlapEnd) {
          count++;
          matchedInterval = iv;
        }
      });

      if (count > 0) {
        u.isEncountered = true;
        u.encounterCount = count; // Đối với đoạn [60, 75], count = 3!
        u.encounteredAtInterval = matchedInterval;
      } else {
        u.isEncountered = false;
        u.encounterCount = 0;
      }
    });

    const encounteredCount = units.filter((u) => u.isEncountered).length;

    return {
      videoId,
      slug: "bai-5-dam-phan-gia-loop-doan-kho",
      title: "第5課 価格交渉と契約条件の確認 (Loop / Replay đoạn khó)",
      japaneseTitle: "価格交渉の妥協点 - Luyện nghe lặp lại câu thoại 3 lần (01:00 → 01:15)",
      thumbnail: "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?q=80&w=800&auto=format&fit=crop",
      duration,
      durationFormatted: "15:00",
      seriesId: "series-business-software-dev",
      seriesTitle: "ソフトウェア開発プロジェクト",
      categoryName: "Learning & Development",
      lastWatchedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 phút trước
      lastWatchedAtFormatted: "5 phút trước",
      lastPosition: 95,
      watchedIntervals: mergedIntervals,
      effectiveWatchDuration: effectiveWatch,
      watchCoveragePercent: Math.round((effectiveWatch / duration) * 100),
      totalLearningUnitsCount: units.length,
      encounteredUnitsCount: encounteredCount,
      absorptionRatePercent: Math.round((encounteredCount / units.length) * 100),
      learningUnits: units,
    };
  })(),

  // ── 1. Video 1: Kịch bản BỎ DỞ SỚM (Xem 45 giây / 15 phút) ───────────────
  // Triết lý: Người dùng chỉ xem 00:00 - 00:45 thì TUYỆT ĐỐI không tính các từ ở phút thứ 1 -> 15.
  (() => {
    const videoId = "52000000-0000-0000-0000-000000000001";
    const duration = 900; // 15 phút
    const intervals: WatchInterval[] = [{ start: 0, end: 45 }]; // Chỉ xem 45s đầu
    const units = createRealisticUnits(videoId, 48, duration, BUSINESS_PATTERNS);

    // Tính toán giao cắt thực tế
    units.forEach((u) => {
      const { isIntersected, interval } = checkIntervalIntersection(u.startTime, u.endTime, intervals);
      u.isEncountered = isIntersected;
      u.encounterCount = isIntersected ? 1 : 0;
      u.encounteredAtInterval = interval;
    });

    const effectiveWatch = calculateEffectiveDuration(intervals);
    const encounteredCount = units.filter((u) => u.isEncountered).length;

    return {
      videoId,
      slug: "bai-1-khoi-dau-chao-hoi-doi-tac",
      title: "第1課 初回訪問のあいさつ",
      japaneseTitle: "初回訪問のあいさつと名刺交換のマナー",
      thumbnail: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=800&auto=format&fit=crop",
      duration,
      durationFormatted: "15:00",
      seriesId: "series-business-software-dev",
      seriesTitle: "ソフトウェア開発プロジェクト",
      categoryName: "Learning & Development",
      lastWatchedAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(), // 15 phút trước
      lastWatchedAtFormatted: "15 phút trước",
      lastPosition: 45,
      watchedIntervals: intervals,
      effectiveWatchDuration: effectiveWatch,
      watchCoveragePercent: Math.round((effectiveWatch / duration) * 100),
      totalLearningUnitsCount: units.length,
      encounteredUnitsCount: encounteredCount,
      absorptionRatePercent: Math.round((encounteredCount / units.length) * 100),
      learningUnits: units,
    };
  })(),

  // ── 2. Video 2: Kịch bản TUA NHẢY CÓC (Seek Jump: Xem [0 - 120] và [600 - 750]) ────
  // Triết lý: Tua từ 02:00 nhảy vọt đến 10:00 -> Tất cả từ vựng giữa 02:00 và 10:00 KHÔNG được tính là đã gặp.
  (() => {
    const videoId = "52000000-0000-0000-0000-000000000002";
    const duration = 750; // 12:30
    const intervals: WatchInterval[] = [
      { start: 0, end: 120 },   // Xem 2 phút đầu
      { start: 600, end: 750 }, // Nhảy cóc xem 2.5 phút cuối
    ];
    const units = createRealisticUnits(videoId, 42, duration, BUSINESS_PATTERNS);

    units.forEach((u) => {
      const { isIntersected, interval } = checkIntervalIntersection(u.startTime, u.endTime, intervals);
      u.isEncountered = isIntersected;
      u.encounterCount = isIntersected ? 1 : 0;
      u.encounteredAtInterval = interval;
    });

    const effectiveWatch = calculateEffectiveDuration(intervals);
    const encounteredCount = units.filter((u) => u.isEncountered).length;

    return {
      videoId,
      slug: "bai-2-kickoff-meeting-muc-dich",
      title: "第2課 キックオフミーティング プロジェクトの目的と概要",
      japaneseTitle: "プロジェクト目的と概要の共有",
      thumbnail: "https://images.unsplash.com/photo-1557804506-669a67965ba0?q=80&w=800&auto=format&fit=crop",
      duration,
      durationFormatted: "12:30",
      seriesId: "series-business-software-dev",
      seriesTitle: "ソフトウェア開発プロジェクト",
      categoryName: "Learning & Development",
      lastWatchedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 giờ trước
      lastWatchedAtFormatted: "2 giờ trước",
      lastPosition: 750,
      watchedIntervals: intervals,
      effectiveWatchDuration: effectiveWatch,
      watchCoveragePercent: Math.round((effectiveWatch / duration) * 100),
      totalLearningUnitsCount: units.length,
      encounteredUnitsCount: encounteredCount,
      absorptionRatePercent: Math.round((encounteredCount / units.length) * 100),
      learningUnits: units,
    };
  })(),

  // ── 3. Video 3: Kịch bản XEM GẦN HOÀN TẤT (Xem 00:00 - 16:30 / 18:20) ──────
  // Triết lý: Xem liên tục đạt 90% dải phát, hấp thu hầu hết các từ vựng cốt lõi
  (() => {
    const videoId = "52000000-0000-0000-0000-000000000003";
    const duration = 1100; // 18:20
    const intervals: WatchInterval[] = [{ start: 0, end: 990 }]; // Xem 16.5 phút
    const units = createRealisticUnits(videoId, 56, duration, BUSINESS_PATTERNS);

    units.forEach((u) => {
      const { isIntersected, interval } = checkIntervalIntersection(u.startTime, u.endTime, intervals);
      u.isEncountered = isIntersected;
      u.encounterCount = isIntersected ? 1 : 0;
      u.encounteredAtInterval = interval;
    });

    const effectiveWatch = calculateEffectiveDuration(intervals);
    const encounteredCount = units.filter((u) => u.isEncountered).length;

    return {
      videoId,
      slug: "bai-3-kickoff-meeting-schedule",
      title: "第3課 キックオフミーティング スケジュールと進め方",
      japaneseTitle: "マスタースケジュールと開発手法の決定",
      thumbnail: "https://images.unsplash.com/photo-1531403009284-440f080d1e12?q=80&w=800&auto=format&fit=crop",
      duration,
      durationFormatted: "18:20",
      seriesId: "series-business-software-dev",
      seriesTitle: "ソフトウェア開発プロジェクト",
      categoryName: "Learning & Development",
      lastWatchedAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(), // Hôm qua
      lastWatchedAtFormatted: "Hôm qua",
      lastPosition: 990,
      watchedIntervals: intervals,
      effectiveWatchDuration: effectiveWatch,
      watchCoveragePercent: Math.round((effectiveWatch / duration) * 100),
      totalLearningUnitsCount: units.length,
      encounteredUnitsCount: encounteredCount,
      absorptionRatePercent: Math.round((encounteredCount / units.length) * 100),
      learningUnits: units,
    };
  })(),

  // ── 4. Video 4: Kịch bản XEM HOÀN TẤT 100% ────────────────────────────────
  // Triết lý: 100% dải thời lượng được phát, toàn bộ 45 LearningUnit đều "Đã gặp"
  (() => {
    const videoId = "52000000-0000-0000-0000-000000000004";
    const duration = 850; // 14:10
    const intervals: WatchInterval[] = [{ start: 0, end: 850 }]; // Xem đủ 100%
    const units = createRealisticUnits(videoId, 45, duration, BUSINESS_PATTERNS);

    units.forEach((u) => {
      const { isIntersected, interval } = checkIntervalIntersection(u.startTime, u.endTime, intervals);
      u.isEncountered = isIntersected;
      u.encounterCount = isIntersected ? 1 : 0;
      u.encounteredAtInterval = interval;
    });

    const effectiveWatch = calculateEffectiveDuration(intervals);
    const encounteredCount = units.filter((u) => u.isEncountered).length;

    return {
      videoId,
      slug: "bai-4-kickoff-meeting-project-team",
      title: "第4課 キックオフミーティング プロジェクト体制の説明",
      japaneseTitle: "プロジェクト体制とメンバー紹介",
      thumbnail: "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?q=80&w=800&auto=format&fit=crop",
      duration,
      durationFormatted: "14:10",
      seriesId: "series-business-software-dev",
      seriesTitle: "ソフトウェア開発プロジェクト",
      categoryName: "Learning & Development",
      lastWatchedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 ngày trước
      lastWatchedAtFormatted: "3 ngày trước",
      lastPosition: 850,
      watchedIntervals: intervals,
      effectiveWatchDuration: effectiveWatch,
      watchCoveragePercent: 100,
      totalLearningUnitsCount: units.length,
      encounteredUnitsCount: encounteredCount,
      absorptionRatePercent: 100,
      learningUnits: units,
    };
  })(),

  // ── 5. Video 5: Kịch bản ANIME / GIẢI TRÍ ĐÃ XEM NHIỀU ĐỢT PHÂN MẢNH ───────
  // Triết lý: Xem đợt 1 [0 - 310s] và đợt 2 [540 - 890s]
  (() => {
    const videoId = "52000000-0000-0000-0000-000000000005";
    const duration = 1335; // 22:15
    const intervals: WatchInterval[] = [
      { start: 0, end: 310 },
      { start: 540, end: 890 },
    ];
    const units = createRealisticUnits(videoId, 64, duration, [
      { exp: "魔法使い", reading: "まほうつかい", meaning: "Pháp sư, phù thủy", level: "N4" as const, pos: "Danh từ", cue: "月白瞳美は魔法使いの家系に生まれた。" },
      { exp: "時間旅行", reading: "じかんりょこう", meaning: "Du hành thời gian (Time travel)", level: "N3" as const, pos: "Danh từ", cue: "祖母の魔法で60年前の時間旅行へ。" },
      { exp: "モノクロ", reading: "モノクロ", meaning: "Đơn sắc, trắng đen", level: "N3" as const, pos: "Từ mượn Katakana", cue: "幼い頃に色覚を失い、世界がモノクロに見える。" },
      { exp: "写真美術部", reading: "しゃしんびじゅつぶ", meaning: "Câu lạc bộ Nhiếp ảnh & Mỹ thuật", level: "N4" as const, pos: "Cụm danh từ", cue: "高校の写真美術部に入部することになった。" },
      { exp: "絵を描く", reading: "えをかく", meaning: "Vẽ tranh", level: "N5" as const, pos: "Cụm động từ", cue: "唯翔が描く絵にだけ色を感じることができる。" },
      ...BUSINESS_PATTERNS,
    ]);

    units.forEach((u) => {
      const { isIntersected, interval } = checkIntervalIntersection(u.startTime, u.endTime, intervals);
      u.isEncountered = isIntersected;
      u.encounterCount = isIntersected ? 1 : 0;
      u.encounteredAtInterval = interval;
    });

    const effectiveWatch = calculateEffectiveDuration(intervals);
    const encounteredCount = units.filter((u) => u.isEncountered).length;

    return {
      videoId,
      slug: "hoc-tieng-nhat-qua-phim-anime-iroduku",
      title: "(255) HỌC TIẾNG NHẬT QUA PHIM ANIME [色づく世界の明日から]",
      japaneseTitle: "色づく世界の明日から - 第1話",
      thumbnail: "https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=800&auto=format&fit=crop",
      duration,
      durationFormatted: "22:15",
      categoryName: "Văn hóa & Phim Anime",
      lastWatchedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      lastWatchedAtFormatted: "5 ngày trước",
      lastPosition: 890,
      watchedIntervals: intervals,
      effectiveWatchDuration: effectiveWatch,
      watchCoveragePercent: Math.round((effectiveWatch / duration) * 100),
      totalLearningUnitsCount: units.length,
      encounteredUnitsCount: encounteredCount,
      absorptionRatePercent: Math.round((encounteredCount / units.length) * 100),
      learningUnits: units,
    };
  })(),
];

// ─────────────────────────────────────────────────────────────────────────────
// WATCH HISTORY SERVICE API
// ─────────────────────────────────────────────────────────────────────────────

export const watchHistoryService = {
  /**
   * Lấy toàn bộ lịch sử video đã xem từ localStorage (fallback về Mock Data ban đầu)
   */
  getAll(): WatchedVideoHistoryItem[] {
    if (typeof window === "undefined") return MOCK_WATCH_HISTORY;

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(MOCK_WATCH_HISTORY));
        return MOCK_WATCH_HISTORY;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
      return MOCK_WATCH_HISTORY;
    } catch {
      return MOCK_WATCH_HISTORY;
    }
  },

  /**
   * Lấy chi tiết lịch sử một video
   */
  getByVideoId(videoId: string): WatchedVideoHistoryItem | null {
    const list = this.getAll();
    return list.find((item) => item.videoId === videoId) || null;
  },

  /**
   * Ghi nhận một khoảng thời gian phát video thực tế [start, end]
   * Khi người dùng xem và phát video, phương thức này sẽ tự động gộp các khoảng
   * và tính toán lại các LearningUnit "Đã gặp" theo đúng nguyên lý giao cắt thời gian.
   */
  recordPlayback(params: {
    videoId: string;
    videoTitle: string;
    japaneseTitle?: string;
    thumbnail: string;
    duration: number;
    seriesTitle?: string;
    categoryName?: string;
    start: number;
    end: number;
    allUnits?: Array<{
      id: string;
      expression: string;
      reading?: string;
      meaningVi: string;
      jlptLevel?: string;
      pos?: string;
      startTime: number;
      endTime: number;
      cueText?: string;
    }>;
  }): WatchedVideoHistoryItem {
    if (typeof window === "undefined") return MOCK_WATCH_HISTORY[0];

    const list = this.getAll();
    let existing = list.find((item) => item.videoId === params.videoId);

    const newInterval: WatchInterval = {
      start: Math.max(0, Math.min(params.start, params.end)),
      end: Math.max(0, Math.max(params.start, params.end)),
    };

    if (!existing) {
      // Khởi tạo mới video trong lịch sử
      const units: HistoryLearningUnit[] = (params.allUnits || []).map((u, idx) => ({
        id: u.id || `${params.videoId}-lu-${idx + 1}`,
        expression: u.expression,
        reading: u.reading,
        meaningVi: u.meaningVi || "Giải nghĩa tiếng Việt",
        jlptLevel: (u.jlptLevel as any) || "N3",
        pos: u.pos || "Từ vựng",
        startTime: u.startTime,
        endTime: u.endTime,
        cueText: u.cueText || u.expression,
        isEncountered: false,
        encounterCount: 0,
      }));

      const merged = mergeIntervals([newInterval]);
      const effectiveDuration = calculateEffectiveDuration(merged);

      // Cập nhật trạng thái gặp từ
      units.forEach((u) => {
        const { isIntersected, interval } = checkIntervalIntersection(u.startTime, u.endTime, merged);
        u.isEncountered = isIntersected;
        u.encounterCount = isIntersected ? 1 : 0;
        u.encounteredAtInterval = interval;
      });

      const encounteredCount = units.filter((u) => u.isEncountered).length;

      existing = {
        videoId: params.videoId,
        title: params.videoTitle,
        japaneseTitle: params.japaneseTitle,
        thumbnail: params.thumbnail,
        duration: params.duration || 600,
        durationFormatted: formatTimeSeconds(params.duration || 600),
        seriesTitle: params.seriesTitle,
        categoryName: params.categoryName || "Learning & Development",
        lastWatchedAt: new Date().toISOString(),
        lastWatchedAtFormatted: "Vừa xong",
        lastPosition: newInterval.end,
        watchedIntervals: merged,
        effectiveWatchDuration: effectiveDuration,
        watchCoveragePercent: Math.min(100, Math.round((effectiveDuration / (params.duration || 600)) * 100)),
        totalLearningUnitsCount: units.length,
        encounteredUnitsCount: encounteredCount,
        absorptionRatePercent: units.length > 0 ? Math.round((encounteredCount / units.length) * 100) : 0,
        learningUnits: units,
      };

      const updatedList = [existing, ...list.filter((x) => x.videoId !== params.videoId)];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
      return existing;
    }

    // Video đã có: Cập nhật dải thời gian phát
    const updatedIntervals = mergeIntervals([...existing.watchedIntervals, newInterval]);
    const effectiveDuration = calculateEffectiveDuration(updatedIntervals);

    // Tính toán lại trạng thái các LearningUnits (tăng encounterCount nếu lặp lại)
    const updatedUnits = existing.learningUnits.map((u) => {
      const { isIntersected: intersectsNew } = checkIntervalIntersection(u.startTime, u.endTime, [newInterval]);
      const { isIntersected: intersectsAll, interval } = checkIntervalIntersection(u.startTime, u.endTime, updatedIntervals);
      const prevCount = u.encounterCount ?? (u.isEncountered ? 1 : 0);
      const newCount = intersectsNew ? prevCount + 1 : (intersectsAll ? Math.max(1, prevCount) : 0);

      return {
        ...u,
        isEncountered: intersectsAll,
        encounterCount: newCount,
        encounteredAtInterval: u.encounteredAtInterval || interval,
      };
    });

    const encounteredCount = updatedUnits.filter((u) => u.isEncountered).length;

    existing.watchedIntervals = updatedIntervals;
    existing.effectiveWatchDuration = effectiveDuration;
    existing.lastPosition = newInterval.end;
    existing.lastWatchedAt = new Date().toISOString();
    existing.lastWatchedAtFormatted = "Vừa xong";
    existing.watchCoveragePercent = Math.min(100, Math.round((effectiveDuration / existing.duration) * 100));
    existing.encounteredUnitsCount = encounteredCount;
    existing.absorptionRatePercent =
      existing.totalLearningUnitsCount > 0
        ? Math.round((encounteredCount / existing.totalLearningUnitsCount) * 100)
        : 0;
    existing.learningUnits = updatedUnits;

    const updatedList = [existing, ...list.filter((x) => x.videoId !== params.videoId)];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
    return existing;
  },

  /**
   * Đánh dấu lưu / bỏ lưu từ vựng vào Flashcard
   */
  toggleFlashcard(videoId: string, unitId: string): boolean {
    const list = this.getAll();
    const item = list.find((x) => x.videoId === videoId);
    if (!item) return false;

    const unit = item.learningUnits.find((u) => u.id === unitId);
    if (!unit) return false;

    const nextSaved = !unit.isSavedToFlashcard;
    const kmId = unit.knowledgeMeaningId?.trim();
    const validKmId = kmId && kmId !== "00000000-0000-0000-0000-000000000000" ? kmId.toLowerCase() : null;
    const exprKey = `${(unit.expression || "").trim()}::${(unit.reading || "").trim()}::${(unit.meaningVi || "").trim()}`;

    item.learningUnits.forEach((u) => {
      const uKm = u.knowledgeMeaningId?.trim();
      const uValidKm = uKm && uKm !== "00000000-0000-0000-0000-000000000000" ? uKm.toLowerCase() : null;
      const uExprKey = `${(u.expression || "").trim()}::${(u.reading || "").trim()}::${(u.meaningVi || "").trim()}`;
      if (
        u.id === unitId ||
        (validKmId && uValidKm === validKmId) ||
        (!validKmId && !uValidKm && uExprKey === exprKey)
      ) {
        u.isSavedToFlashcard = nextSaved;
      }
    });

    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return nextSaved;
  },

  /**
   * Xóa một video khỏi lịch sử xem
   */
  deleteItem(videoId: string): void {
    const list = this.getAll().filter((item) => item.videoId !== videoId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  },

  /**
   * Khôi phục lại dữ liệu mẫu mặc định
   */
  resetToDefaultMock(): WatchedVideoHistoryItem[] {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(MOCK_WATCH_HISTORY));
    return MOCK_WATCH_HISTORY;
  },

  /**
   * Xóa toàn bộ lịch sử
   */
  clearAll(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
  },
};

