"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { QuizSummary } from "@/components/srs/quiz/quiz-summary";
import { QuizQuestionCard } from "@/components/srs/quiz/quiz-question-card";
import { QuizSessionResult, SrsQuizQuestion } from "@/types/srs";
import {
  Sparkles,
  ArrowLeft,
  RefreshCw,
  Headphones,
  FileCheck2,
  Gamepad2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Check,
  ExternalLink,
} from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

// =============================================================================
// DỮ LIỆU MOCK 18 CÂU HỎI QUIZ CHUẨN (3 ĐÚNG, 15 SAI - THEO ẢNH USER)
// =============================================================================
const MOCK_QUESTIONS_DATA: Array<{
  kanjiWord: string;
  reading: string;
  meaningVi: string;
  isCorrect: boolean;
  videoTitle: string;
  timestamp: string;
  nativeProTip: string;
  exampleJp: string;
  exampleVi: string;
  distractors: string[];
  pastMistakeDate?: string;
}> = [
  {
    kanjiWord: "何かありましたら",
    reading: "なにかありましたら",
    meaningVi: "Nếu có điều gì (xảy ra / cần giúp)...",
    isCorrect: false,
    videoTitle: "Bài 6: Quy định công ty của khách hàng",
    timestamp: "01:09",
    nativeProTip: "Hãy ôn lại ví dụ câu thoại và luyện nghe phát âm để khắc sâu trí nhớ nhé! Thường dùng ở cuối email hoặc khi chào khách: 何かありましたら、いつでもご連絡ください。",
    exampleJp: "「他 何か気になることはありますか？」",
    exampleVi: "Có điều gì khác làm phiền bạn không?",
    distractors: ["課題が発生する", "ご確認のほど", "お疲れ様でした"],
    pastMistakeDate: "06/11/2026",
  },
  {
    kanjiWord: "記載内容",
    reading: "きさいないよう",
    meaningVi: "Nội dung được ghi chép / văn bản",
    isCorrect: false,
    videoTitle: "Bài 1: Hướng dẫn tài liệu dự án",
    timestamp: "00:22",
    nativeProTip: "「記載」(Ký tái) chỉ hành động viết hoặc in lên giấy tờ, hợp đồng. Tránh nhầm với 記入 (nhập vào form).",
    exampleJp: "「記載内容をご確認いただけますでしょうか。」",
    exampleVi: "Xin vui lòng xác nhận nội dung đã ghi.",
    distractors: ["添付資料", "確認事項", "提出期限"],
  },
  {
    kanjiWord: "課題が発生する",
    reading: "かだいがはっせいする",
    meaningVi: "Phát sinh vấn đề cần giải quyết",
    isCorrect: false,
    videoTitle: "Bài 2: Họp Kick-off: Mục đích dự án",
    timestamp: "01:33",
    nativeProTip: "Trong quản lý dự án Nhật Bản, 課題 (kadai) là vấn đề đã nhận diện cần giải pháp, còn 問題 (mondai) là sự cố bất thường.",
    exampleJp: "「開発フェーズで新たな課題が発生いたしました。」",
    exampleVi: "Trong giai đoạn phát triển đã phát sinh vấn đề mới.",
    distractors: ["進捗が遅れる", "仕様を変更する", "承認を得る"],
    pastMistakeDate: "05/11/2026",
  },
  {
    kanjiWord: "御社",
    reading: "おんしゃ",
    meaningVi: "Quý công ty (dùng trong văn nói)",
    isCorrect: true,
    videoTitle: "Bài 4: Đàm phán cùng đối tác",
    timestamp: "02:07",
    nativeProTip: "Quy tắc vàng kính ngữ: Văn nói dùng 御社 (Onsha), văn viết / email dùng 貴社 (Kisha). Bạn đã nhớ rất chính xác!",
    exampleJp: "「御社の素晴らしい技術力に深く感銘を受けました。」",
    exampleVi: "Chúng tôi rất ấn tượng với năng lực công nghệ của quý công ty.",
    distractors: ["弊社", "貴社", "当社"],
  },
  {
    kanjiWord: "ご検討",
    reading: "ごけんとう",
    meaningVi: "Cân nhắc, xem xét kỹ lưỡng",
    isCorrect: false,
    videoTitle: "Bài 3: Gửi báo giá dự án IT",
    timestamp: "03:45",
    nativeProTip: "Mẫu câu kinh điển: 何卒ご検討のほどよろしくお願いいたします (Rất mong quý công ty xem xét).",
    exampleJp: "「提案書をお送りしましたので、ご検討をお願いいたします。」",
    exampleVi: "Tôi đã gửi bản đề xuất, xin vui lòng xem xét giúp.",
    distractors: ["ご案内", "ご相談", "ご報告"],
  },
  {
    kanjiWord: "恐れ入りますが",
    reading: "おそれいりますが",
    meaningVi: "Tôi rất xin lỗi vì đã làm phiền nhưng...",
    isCorrect: false,
    videoTitle: "Bài 5: Nhờ khách hàng xác nhận tài liệu",
    timestamp: "01:15",
    nativeProTip: "Là đệm từ (クッション言葉) lịch sự bậc nhất khi mở đầu một yêu cầu đối với cấp trên hoặc đối tác.",
    exampleJp: "「大変恐れ入りますが、本日中にご返信いただけますか。」",
    exampleVi: "Thật ngại quá nhưng xin anh/chị phản hồi trong ngày hôm nay được không ạ.",
    distractors: ["申し訳ございません", "失礼いたします", "お邪魔します"],
  },
  {
    kanjiWord: "承知いたしました",
    reading: "しょうちいたしました",
    meaningVi: "Tôi đã hiểu rõ / xin tiếp thu (khiêm nhường ngữ)",
    isCorrect: false,
    videoTitle: "Bài 1: Giao tiếp nội bộ công ty",
    timestamp: "00:48",
    nativeProTip: "Tránh dùng 了解しました với sếp hoặc khách hàng; hãy luôn dùng 承知いたしました hoặc かしこまりました.",
    exampleJp: "「ご指示の件、承知いたしました。直ちに着手します。」",
    exampleVi: "Về việc anh chỉ đạo, tôi đã hiểu rõ. Tôi sẽ tiến hành ngay.",
    distractors: ["了解しました", "わかりました", "存じ上げます"],
  },
  {
    kanjiWord: "念のため",
    reading: "ねんのため",
    meaningVi: "Để cho chắc chắn / đề phòng",
    isCorrect: false,
    videoTitle: "Bài 7: Kiểm tra checklist phát hành",
    timestamp: "04:12",
    nativeProTip: "Dùng khi bạn muốn xác nhận lại một việc đã biết để tránh sai sót: 念のため確認させてください.",
    exampleJp: "「念のため、バックアップを取っておきましょう。」",
    exampleVi: "Để cho chắc chắn, chúng ta hãy sao lưu dữ liệu trước nhé.",
    distractors: ["念入りに", "念願の", "思いがけず"],
  },
  {
    kanjiWord: "お手数をおかけします",
    reading: "おてすうをおかけします",
    meaningVi: "Làm phiền / phiền anh chị mất công",
    isCorrect: false,
    videoTitle: "Bài 8: Gửi mail nhờ vả phòng kế toán",
    timestamp: "02:30",
    nativeProTip: "Dùng để cảm ơn và xin lỗi trước khi nhờ ai đó thực hiện việc tốn thời gian công sức.",
    exampleJp: "「お手数をおかけしますが、ご捺印のほどお願いいたします。」",
    exampleVi: "Xin phiền anh chị đóng dấu giúp chúng tôi ạ.",
    distractors: ["ご迷惑をかけます", "ご苦労様です", "お世話になります"],
  },
  {
    kanjiWord: "進捗状況",
    reading: "しんちょくじょうきょう",
    meaningVi: "Tình hình tiến độ công việc",
    isCorrect: true,
    videoTitle: "Bài 2: Báo cáo Scrum hàng ngày",
    timestamp: "00:35",
    nativeProTip: "Thường đi kèm các động từ: 進捗状況を確認する (kiểm tra tiến độ), 進捗状況を共有する (chia sẻ tiến độ).",
    exampleJp: "「現在のタスクの進捗状況を報告いたします。」",
    exampleVi: "Tôi xin phép báo cáo tình hình tiến độ của task hiện tại.",
    distractors: ["開発工程", "作業効率", "達成目標"],
  },
  {
    kanjiWord: "納期",
    reading: "のうき",
    meaningVi: "Thời hạn giao hàng / Deadline bàn giao",
    isCorrect: false,
    videoTitle: "Bài 9: Đàm phán lịch bàn giao dự án",
    timestamp: "05:10",
    nativeProTip: "納期厳守 (Nouki genshu - tuân thủ nghiêm ngặt deadline) là văn hóa cốt lõi của các công ty công nghệ Nhật Bản.",
    exampleJp: "「品質を保ちながら納期に間に合わせる必要があります。」",
    exampleVi: "Cần phải kịp thời hạn bàn giao trong khi vẫn đảm bảo chất lượng.",
    distractors: ["期限", "日程", "期間"],
  },
  {
    kanjiWord: "打ち合わせ",
    reading: "うちあわせ",
    meaningVi: "Cuộc họp ngắn / trao đổi công việc",
    isCorrect: false,
    videoTitle: "Bài 3: Sắp xếp lịch họp trực tuyến",
    timestamp: "01:50",
    nativeProTip: "打ち合わせ thường mang tính chất trao đổi nhóm linh hoạt hơn so với 会議 (hội nghị trang trọng).",
    exampleJp: "「午後からクライアントとの打ち合わせが入っています。」",
    exampleVi: "Buổi chiều tôi có lịch họp trao đổi với khách hàng.",
    distractors: ["相談会", "面談", "面接"],
  },
  {
    kanjiWord: "仕様書",
    reading: "しようしょ",
    meaningVi: "Tài liệu đặc tả yêu cầu phần mềm",
    isCorrect: false,
    videoTitle: "Bài 1: Phân tích tài liệu SRS",
    timestamp: "02:18",
    nativeProTip: "Trong lập trình phần mềm: 基本設計書 (Basic Design), 詳細設計書 (Detailed Design), 機能仕様書 (Functional Spec).",
    exampleJp: "「最新の仕様書に基づいてコーディングを行ってください。」",
    exampleVi: "Vui lòng tiến hành code dựa theo tài liệu đặc tả mới nhất.",
    distractors: ["設計書", "要件定義書", "報告書"],
  },
  {
    kanjiWord: "対応いたします",
    reading: "たいおういたします",
    meaningVi: "Chúng tôi sẽ xử lý / giải quyết ngay",
    isCorrect: false,
    videoTitle: "Bài 6: Phản hồi thắc mắc của khách",
    timestamp: "03:12",
    nativeProTip: "Khi nhận yêu cầu từ khách, câu trả lời tiêu chuẩn nhanh nhất là: 早急に対応いたします (Chúng tôi sẽ xử lý khẩn trương).",
    exampleJp: "「ご指摘のバグにつきましては、本日中に対応いたします。」",
    exampleVi: "Về lỗi mà quý khách đã chỉ ra, chúng tôi sẽ xử lý trong ngày hôm nay.",
    distractors: ["処理します", "解決します", "片付けます"],
  },
  {
    kanjiWord: "担当者",
    reading: "たんとうしゃ",
    meaningVi: "Người phụ trách / đầu mối liên hệ",
    isCorrect: false,
    videoTitle: "Bài 4: Liên hệ bộ phận kỹ thuật",
    timestamp: "00:55",
    nativeProTip: "Khi gọi điện đến công ty khác: 〇〇の担当者様はいらっしゃいますでしょうか.",
    exampleJp: "「本件の担当者にお繋ぎいたしますので少々お待ちください。」",
    exampleVi: "Tôi xin phép nối máy cho người phụ trách việc này, xin vui lòng đợi chút.",
    distractors: ["責任者", "関係者", "管理者"],
  },
  {
    kanjiWord: "見積もり",
    reading: "みつもり",
    meaningVi: "Bảng báo giá dự toán chi phí",
    isCorrect: false,
    videoTitle: "Bài 5: Soạn thảo hợp đồng kinh doanh",
    timestamp: "04:30",
    nativeProTip: "Từ hay đi kèm: 見積書 (bản báo giá), 見積もりを出す (đưa ra báo giá), 相見積もり (so sánh nhiều báo giá).",
    exampleJp: "「概算の見積もりを明朝までにお送りできますか。」",
    exampleVi: "Anh có thể gửi bản báo giá ước tính trước sáng mai không?",
    distractors: ["請求書", "領収書", "納品書"],
  },
  {
    kanjiWord: "共有させていただきます",
    reading: "きょうゆうさせていただきます",
    meaningVi: "Tôi xin phép được chia sẻ (thông tin)",
    isCorrect: false,
    videoTitle: "Bài 7: Họp báo cáo cuối tuần",
    timestamp: "01:40",
    nativeProTip: "Cụm kính ngữ させていただきます được dùng rất phổ biến trong văn phòng Nhật khi gửi thông báo hay đính kèm tài liệu.",
    exampleJp: "「本日の議事録をチーム全員に共有させていただきます。」",
    exampleVi: "Tôi xin phép chia sẻ biên bản cuộc họp hôm nay tới toàn thể nhóm.",
    distractors: ["連絡します", "教えます", "伝えます"],
  },
  {
    kanjiWord: "よろしくお願いいたします",
    reading: "よろしくおねがいいたします",
    meaningVi: "Rất mong nhận được sự giúp đỡ của anh/chị",
    isCorrect: true,
    videoTitle: "Bài 10: Chào tạm biệt sau buổi họp online",
    timestamp: "06:00",
    nativeProTip: "Câu chào kết thúc cuộc họp hoặc email cơ bản và quan trọng nhất trong thương mại Nhật Bản.",
    exampleJp: "「今後とも何卒よろしくお願い申し上げます。」",
    exampleVi: "Từ nay về sau cũng rất mong tiếp tục nhận được sự chiếu cố của quý vị.",
    distractors: ["失礼します", "ご苦労様でした", "お大事に"],
  },
];

// =============================================================================
// DỮ LIỆU MOCK ĐA PHƯƠNG TIỆN (LISTENING, IMAGE, VIDEO - 6 CÂU)
// =============================================================================
const MOCK_MULTIMODAL_DATA: Array<{
  id: string;
  title: string;
  question: string;
  questionType: string;
  kanjiWord: string;
  reading: string;
  meaningVi: string;
  audioUrl?: string;
  imageUrl?: string;
  videoUrl?: string;
  videoThumbnail?: string;
  videoTitle: string;
  timestamp: string;
  isCorrect: boolean;
  userAnswer?: string;
  correctAnswer: string;
  options?: Array<{ id: string; text: string; subText?: string }>;
  correctOptionId?: string;
  userSelectedOptionId?: string;
  nativeProTip: string;
  exampleJp: string;
  exampleVi: string;
}> = [
  // 1. Listening Multiple Choice (Trắc nghiệm nghe hiểu giao tiếp)
  {
    id: "demo-mm-1",
    title: "Câu hỏi 1 (Listening)",
    question: "Nghe đoạn audio bên dưới và chọn lời hồi đáp phù hợp nhất trong giao tiếp công sở:",
    questionType: "LISTENING_MCQ",
    kanjiWord: "恐れ入りますが",
    reading: "おそれいりますが",
    meaningVi: "Tôi rất xin lỗi vì đã làm phiền nhưng...",
    videoTitle: "Bài 5: Nhờ đối tác xác nhận tài liệu",
    timestamp: "01:15",
    isCorrect: true,
    correctAnswer: "承知いたしました。すぐに確認いたします。",
    options: [
      { id: "opt-mm-1-a", text: "承知いたしました。すぐに確認いたします。", subText: "Tôi đã hiểu rõ, tôi sẽ kiểm tra ngay lập tức." },
      { id: "opt-mm-1-b", text: "お疲れ様でした。お先に失礼します。", subText: "Chào anh chị tôi về trước." },
      { id: "opt-mm-1-c", text: "初めまして、どうぞよろしくお願いいたします。", subText: "Chào hỏi lần đầu gặp." },
      { id: "opt-mm-1-d", text: "ご苦労様でした。", subText: "Chỉ dùng cho cấp dưới." },
    ],
    correctOptionId: "opt-mm-1-a",
    userSelectedOptionId: "opt-mm-1-a",
    nativeProTip: "Khi đối tác mở đầu bằng 「恐れ入りますが...」(Thật ngại quá xin làm phiền anh/chị), câu phản hồi tiêu chuẩn lịch sự nhất là 「承知いたしました」(Tôi đã hiểu rõ).",
    exampleJp: "「大変恐れ入りますが、もう一度ご説明いただけますでしょうか。」",
    exampleVi: "Thật ngại quá nhưng anh/chị có thể giải thích lại một lần nữa giúp tôi được không?",
  },
  // 2. Listening Dictation / Writing (Nghe & Gõ Hiragana)
  {
    id: "demo-mm-2",
    title: "Câu hỏi 2 (Nghe & Gõ)",
    question: "Nghe audio câu thoại sau và gõ lại từ vựng bạn nghe được bằng chữ Hiragana:",
    questionType: "LISTENING_DICTATION",
    kanjiWord: "納期",
    reading: "のうき",
    meaningVi: "Thời hạn giao hàng / Deadline bàn giao",
    videoTitle: "Bài 9: Đàm phán lịch bàn giao dự án",
    timestamp: "05:10",
    isCorrect: true,
    userAnswer: "のうき",
    correctAnswer: "のうき",
    nativeProTip: "納期 (のうき) - Deadline bàn giao sản phẩm. Nhớ phát âm trường âm dài ở chữ のう nhé!",
    exampleJp: "「品質を保ちながら納期に間に合わせる必要があります。」",
    exampleVi: "Cần phải kịp thời hạn bàn giao trong khi vẫn đảm bảo chất lượng.",
  },
  // 3. Image Context Multiple Choice (Biển báo ga tàu điện Tokyo)
  {
    id: "demo-mm-3",
    title: "Câu hỏi 3 (Hình ảnh)",
    question: "Quan sát hình ảnh biển báo tại ga tàu điện Tokyo bên dưới. Ký hiệu 「非常口」 có ý nghĩa gì?",
    questionType: "IMAGE_CHOICE",
    kanjiWord: "非常口",
    reading: "ひじょうぐち",
    meaningVi: "Cửa thoát hiểm khẩn cấp",
    imageUrl: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80",
    videoTitle: "Ngữ cảnh thực tế: Biển báo ga tàu điện ngầm Tokyo",
    timestamp: "Biển chỉ dẫn",
    isCorrect: true,
    correctAnswer: "Lối thoát hiểm khẩn cấp (Emergency Exit)",
    options: [
      { id: "opt-mm-3-a", text: "Lối thoát hiểm khẩn cấp (Emergency Exit)", subText: "Lối thoát hiểm khi có sự cố khẩn cấp" },
      { id: "opt-mm-3-b", text: "Phòng chờ tàu cao tốc Shinkansen", subText: "Waiting Lounge" },
      { id: "opt-mm-3-c", text: "Quầy đổi vé tự động", subText: "Ticket Machine" },
      { id: "opt-mm-3-d", text: "Khu vực hút thuốc", subText: "Smoking Area" },
    ],
    correctOptionId: "opt-mm-3-a",
    userSelectedOptionId: "opt-mm-3-a",
    nativeProTip: "非常 (Hắc thường) = Khẩn cấp, 口 (Khẩu) = Cửa/Lối ra. Biển báo màu xanh lá cây đặc trưng ở mọi nhà ga và tòa nhà Nhật Bản.",
    exampleJp: "「非常口はこちらです。慌てずに避難してください。」",
    exampleVi: "Lối thoát hiểm ở hướng này. Xin hãy sơ tán bình tĩnh.",
  },
  // 4. Image Context (Biển hiệu quán ăn Nhật Bản)
  {
    id: "demo-mm-4",
    title: "Câu hỏi 4 (Hình ảnh)",
    question: "Nhìn biển hiệu trước quán ăn Nhật Bản dưới đây. Biển hiệu ghi 「営業中」 mang ý nghĩa gì?",
    questionType: "IMAGE_CHOICE",
    kanjiWord: "営業中",
    reading: "えいぎょうちゅう",
    meaningVi: "Đang mở cửa kinh doanh / phục vụ",
    imageUrl: "https://images.unsplash.com/photo-1554502078-ef0fc409efce?w=800&auto=format&fit=crop&q=80",
    videoTitle: "Ngữ cảnh đời sống: Biển hiệu phố ẩm thực Nhật Bản",
    timestamp: "Biển hiệu quán",
    isCorrect: false,
    correctAnswer: "Đang mở cửa kinh doanh / phục vụ",
    options: [
      { id: "opt-mm-4-a", text: "Đã đóng cửa nghỉ trưa", subText: "Tạm dừng đón khách" },
      { id: "opt-mm-4-b", text: "Đang mở cửa kinh doanh / phục vụ", subText: "Open for business" },
      { id: "opt-mm-4-c", text: "Quán chỉ nhận khách đặt bàn trước", subText: "Reservation only" },
      { id: "opt-mm-4-d", text: "Khu vực nội bộ dành cho nhân viên", subText: "Staff only" },
    ],
    correctOptionId: "opt-mm-4-b",
    userSelectedOptionId: "opt-mm-4-a",
    nativeProTip: "営業 (Doanh nghiệp) + 中 (Đang trong lúc). Khi thấy biển 営業中 bạn hoàn toàn có thể tự tin bước vào quán gọi món!",
    exampleJp: "「本日も深夜24時まで営業中となっております。」",
    exampleVi: "Hôm nay chúng tôi mở cửa phục vụ đến 24 giờ đêm.",
  },
  // 5. Video Context Multiple Choice (Video clip hội thoại)
  {
    id: "demo-mm-5",
    title: "Câu hỏi 5 (Video)",
    question: "Xem đoạn clip bài học dưới đây và cho biết nhân viên đang chủ động báo cáo điều gì với trưởng nhóm?",
    questionType: "VIDEO_CLIP",
    kanjiWord: "進捗状況",
    reading: "しんちょくじょうきょう",
    meaningVi: "Tình hình tiến độ công việc",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    videoThumbnail: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80",
    videoTitle: "Bài 2: Báo cáo Scrum tiến độ dự án IT",
    timestamp: "00:35",
    isCorrect: true,
    correctAnswer: "Báo cáo tình hình tiến độ dự án (進捗状況)",
    options: [
      { id: "opt-mm-5-a", text: "Báo cáo tình hình tiến độ dự án (進捗状況)", subText: "Chia sẻ tiến độ hoàn thành các task" },
      { id: "opt-mm-5-b", text: "Xin nghỉ phép đột xuất do việc gia đình", subText: "Xin nghỉ ốm" },
      { id: "opt-mm-5-c", text: "Từ chối tiếp nhận thêm thành viên mới", subText: "Phàn nàn nhân sự" },
      { id: "opt-mm-5-d", text: "Yêu cầu nâng cấp thiết bị màn hình làm việc", subText: "Đề xuất thiết bị" },
    ],
    correctOptionId: "opt-mm-5-a",
    userSelectedOptionId: "opt-mm-5-a",
    nativeProTip: "Trong buổi họp Daily Standup, cụm từ thường dùng nhất là 「現在の進捗状況を共有いたします」(Tôi xin phép chia sẻ tiến độ hiện tại).",
    exampleJp: "「現在のタスクの進捗状況を報告いたします。」",
    exampleVi: "Tôi xin phép báo cáo tình hình tiến độ của task hiện tại.",
  },
  // 6. Video Dictation / Writing (Xem video & Điền từ kanji)
  {
    id: "demo-mm-6",
    title: "Câu hỏi 6 (Video & Điền từ)",
    question: "Xem đoạn video sau và điền từ còn thiếu vào câu: 「開発フェーズで新たな_____が発生いたしました。」:",
    questionType: "VIDEO_DICTATION",
    kanjiWord: "課題",
    reading: "かだい",
    meaningVi: "Vấn đề cần giải quyết / Thách thức",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    videoThumbnail: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600&auto=format&fit=crop&q=80",
    videoTitle: "Bài 2: Họp Kick-off: Mục đích và rủi ro",
    timestamp: "01:33",
    isCorrect: false,
    userAnswer: "もんだい",
    correctAnswer: "かだい",
    nativeProTip: "Trong quản lý dự án Nhật Bản: 課題 (kadai) là vấn đề đã nhận diện cần giải pháp, còn 問題 (mondai) là sự cố bất thường phát sinh đột ngột.",
    exampleJp: "「開発フェーズで新たな課題が発生いたしました。」",
    exampleVi: "Trong giai đoạn phát triển đã phát sinh vấn đề mới cần giải quyết.",
  },
];

// Tạo cấu trúc QuizSessionResult hoàn chỉnh cho bộ Standard
function buildStandardQuizSession(count: number = 18): QuizSessionResult {
  const dataset = count === 3 ? MOCK_QUESTIONS_DATA.slice(0, 3) : MOCK_QUESTIONS_DATA;
  const updatedQuestions = dataset.map((item, index) => {
    const questionId = `demo-q-${index + 1}`;
    const correctOptId = `opt-${index}-correct`;
    const userSelectedOptId = item.isCorrect ? correctOptId : `opt-${index}-wrong-0`;

    const options = [
      { id: correctOptId, text: item.meaningVi },
      ...item.distractors.map((text, dIdx) => ({
        id: `opt-${index}-wrong-${dIdx}`,
        text,
      })),
    ];

    const shuffledOptions = [...options].sort((a, b) => a.id.localeCompare(b.id));

    const srsQuestion: SrsQuizQuestion = {
      id: questionId,
      title: `Câu hỏi ${index + 1}`,
      question: `Từ/ngữ pháp nào sau đây có ý nghĩa là: "${item.meaningVi}"?`,
      questionType: "MULTIPLE_CHOICE",
      kanjiWord: item.kanjiWord,
      reading: item.reading,
      originType: "saved_phrase",
      originContext: {
        videoId: `vid-${index + 1}`,
        videoTitle: item.videoTitle,
        timestamp: item.timestamp,
        savedText: item.exampleJp,
        targetWord: item.kanjiWord,
        videoThumbnail:
          "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80",
      },
      options: shuffledOptions,
      correctOptionId: correctOptId,
      sm2State: {
        repetitions: item.isCorrect ? 3 : 1,
        easeFactor: 2.5,
        intervalDays: item.isCorrect ? 3 : 1,
        retentionScore: item.isCorrect ? 63 : 20,
      },
      adaptiveFeedback: {
        correctTitle: "Giải thích ngữ cảnh chuẩn xác",
        correctExplanation: `「${item.kanjiWord}」(${item.reading}) mang ý nghĩa: ${item.meaningVi}.`,
        wrongExplanation: item.isCorrect
          ? `Chính xác! 「${item.kanjiWord}」 có nghĩa chuẩn xác là "${item.meaningVi}".`
          : `Cần củng cố thêm! Bạn đã chọn nhầm sang "${item.distractors[0]}", nhưng đáp án chính xác là "${item.meaningVi}".`,
        nativeProTip: item.nativeProTip,
        usageExampleJp: item.exampleJp,
        usageExampleVi: item.exampleVi,
        pastMistakeHistory: item.pastMistakeDate
          ? {
              hasPastMistake: true,
              lastAttemptDate: item.pastMistakeDate,
              historyNote: item.isCorrect
                ? `Ký ức AI: Bạn đã khắc phục được lỗi sai ở câu này so với lần làm trước (${item.pastMistakeDate})!`
                : `Ký ức AI: Hồi xưa bạn cũng từng sai ở câu này nè! Đã chọn nhầm sang đáp án gây nhiễu.`,
            }
          : undefined,
      },
    };

    return {
      question: srsQuestion,
      userSelectedId: userSelectedOptId,
      isCorrect: item.isCorrect,
      previousRetention: item.isCorrect ? 45 : 30,
      newRetention: item.isCorrect ? 63 : 20,
      newIntervalDays: item.isCorrect ? 3 : 1,
    };
  });

  const correctCount = updatedQuestions.filter((q) => q.isCorrect).length;
  const total = updatedQuestions.length;
  const accuracyRate = Math.round((correctCount / total) * 100);

  return {
    totalQuestions: total,
    dueReviewedCount: total,
    correctCount,
    accuracyRate,
    xpEarned: correctCount * 25,
    solidifiedCount: 1,
    updatedQuestions,
  };
}

// Tạo cấu trúc QuizSessionResult hoàn chỉnh cho bộ Đa Phương Tiện (Multimodal 6 câu)
function buildMultimodalQuizSession(): QuizSessionResult {
  const updatedQuestions = MOCK_MULTIMODAL_DATA.map((item, index) => {
    const isTyping =
      item.questionType.includes("DICTATION") ||
      !item.options ||
      item.options.length === 0;

    const srsQuestion: SrsQuizQuestion = {
      id: item.id,
      title: item.title,
      question: item.question,
      questionType: item.questionType,
      kanjiWord: item.kanjiWord,
      reading: item.reading,
      imageUrl: item.imageUrl,
      audioUrl: item.audioUrl,
      videoUrl: item.videoUrl,
      originType: "saved_phrase",
      originContext: {
        videoId: `mm-vid-${index + 1}`,
        videoTitle: item.videoTitle,
        timestamp: item.timestamp,
        savedText: item.exampleJp,
        targetWord: item.kanjiWord,
        videoThumbnail: item.videoThumbnail,
        videoSrc: item.videoUrl,
      },
      options: item.options || [],
      correctOptionId: item.correctOptionId || item.correctAnswer,
      sm2State: {
        repetitions: item.isCorrect ? 3 : 1,
        easeFactor: 2.5,
        intervalDays: item.isCorrect ? 3 : 1,
        retentionScore: item.isCorrect ? 70 : 25,
      },
      adaptiveFeedback: {
        correctTitle: "Giải thích ngữ cảnh đa phương tiện",
        correctExplanation: `「${item.kanjiWord}」(${item.reading}): ${item.meaningVi}.`,
        wrongExplanation: item.isCorrect
          ? `Chính xác! Bạn đã chọn đáp án đúng cho ngữ cảnh này.`
          : `Cần củng cố thêm! Bạn đã chọn câu trả lời chưa chuẩn xác. Đáp án chính xác là: "${item.correctAnswer}".`,
        nativeProTip: item.nativeProTip,
        usageExampleJp: item.exampleJp,
        usageExampleVi: item.exampleVi,
      },
    };

    return {
      question: srsQuestion,
      userSelectedId: isTyping
        ? item.userAnswer || ""
        : item.userSelectedOptionId || item.correctOptionId || "",
      isCorrect: item.isCorrect,
      previousRetention: item.isCorrect ? 50 : 30,
      newRetention: item.isCorrect ? 70 : 25,
      newIntervalDays: item.isCorrect ? 3 : 1,
    };
  });

  const correctCount = updatedQuestions.filter((q) => q.isCorrect).length;
  const total = updatedQuestions.length;
  const accuracyRate = Math.round((correctCount / total) * 100);

  return {
    totalQuestions: total,
    dueReviewedCount: total,
    correctCount,
    accuracyRate,
    xpEarned: correctCount * 25,
    solidifiedCount: 2,
    updatedQuestions,
  };
}

export default function QuizDemoPage() {
  const [activePreset, setActivePreset] = useState<"18" | "3" | "multimodal">("multimodal");
  const [sessionResult, setSessionResult] = useState<QuizSessionResult>(() =>
    buildMultimodalQuizSession()
  );

  // Tab View Mode: "summary" (xem 4 thẻ tổng kết) hoặc "live_card" (làm thử trực tiếp từng câu)
  const [viewMode, setViewMode] = useState<"summary" | "live_card">("summary");
  const [liveIndex, setLiveIndex] = useState<number>(0);
  const [liveSelectedAnswer, setLiveSelectedAnswer] = useState<string>("");
  const [isLiveAnswered, setIsLiveAnswered] = useState<boolean>(false);

  // Dropdown state
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  // Tự động đóng dropdown khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isDropdownOpen]);

  // Tải Preset
  const handleLoadPreset = (type: "18" | "3" | "multimodal") => {
    setActivePreset(type);
    setLiveIndex(0);
    setIsLiveAnswered(false);
    setLiveSelectedAnswer("");
    setIsDropdownOpen(false);

    if (type === "multimodal") {
      setSessionResult(buildMultimodalQuizSession());
      toast.success("Đã nạp Bộ Đa Phương Tiện (Nghe, Ảnh, Video)!");
    } else if (type === "3") {
      setSessionResult(buildStandardQuizSession(3));
      toast.success("Đã nạp Bộ 3 câu trắc nghiệm mẫu!");
    } else {
      setSessionResult(buildStandardQuizSession(18));
      toast.success("Đã nạp Bộ 18 câu trắc nghiệm đầy đủ!");
    }
  };

  const handleRestart = (mode: "All" | "MistakesOnly") => {
    setIsDropdownOpen(false);
    if (mode === "MistakesOnly") {
      const filtered = sessionResult.updatedQuestions.filter((q) => !q.isCorrect);
      toast.success(`Đang mô phỏng chế độ luyện lại ${filtered.length} câu sai...`);
      setSessionResult((prev) => ({
        ...prev,
        totalQuestions: filtered.length,
        correctCount: 0,
        accuracyRate: 0,
        updatedQuestions: filtered,
      }));
    } else {
      handleLoadPreset(activePreset);
    }
  };

  // Live Card Actions
  const currentLiveQuestion = sessionResult.updatedQuestions[liveIndex]?.question;

  const handleLiveSelectOption = (optId: string) => {
    setLiveSelectedAnswer(optId);
  };

  const handleLiveSubmit = () => {
    if (!liveSelectedAnswer) {
      toast.error("Vui lòng chọn hoặc gõ câu trả lời trước!");
      return;
    }
    setIsLiveAnswered(true);
    toast.success("Đã ghi nhận câu trả lời!");
  };

  const handleLiveNext = () => {
    if (liveIndex < sessionResult.updatedQuestions.length - 1) {
      setLiveIndex((prev) => prev + 1);
      setIsLiveAnswered(false);
      setLiveSelectedAnswer("");
    } else {
      setViewMode("summary");
      toast.success("Bạn đã hoàn thành lượt làm thử! Đang mở trang tổng kết...");
    }
  };

  const handleLivePrev = () => {
    if (liveIndex > 0) {
      setLiveIndex((prev) => prev - 1);
      setIsLiveAnswered(false);
      setLiveSelectedAnswer("");
    }
  };

  // NÚT BẤM DROPDOWN GỌN GÀNG ĐẶT GẦN CHỮ "KHÁ TỐT" THEO YÊU CẦU NGƯỜI DÙNG
  const renderDemoDropdown = () => (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsDropdownOpen((prev) => !prev)}
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold transition-all shadow-2xs border cursor-pointer select-none",
          isDropdownOpen
            ? "bg-[#5B8267] text-white border-[#5B8267] ring-2 ring-[#5B8267]/20"
            : "bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-300/80 dark:border-amber-700/80 hover:bg-amber-100 dark:hover:bg-amber-900/40"
        )}
        title="Bấm để chọn bộ dữ liệu mẫu hoặc đổi chế độ kiểm tra"
      >
        <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
        <span>Demo SRS</span>
        <ChevronDown
          className={cn(
            "w-3 h-3 transition-transform duration-200",
            isDropdownOpen && "rotate-180"
          )}
        />
      </button>

      {/* POP-OVER MENU */}
      {isDropdownOpen && (
        <div className="absolute left-0 top-full mt-1.5 w-68 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-2 space-y-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
          {/* Nhóm 1: Chọn bộ câu hỏi */}
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-2 py-1">
              Bộ câu hỏi mẫu (Presets)
            </div>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => handleLoadPreset("multimodal")}
                className={cn(
                  "w-full text-left px-2.5 py-1.5 rounded-xl font-bold flex items-center justify-between transition-colors cursor-pointer",
                  activePreset === "multimodal"
                    ? "bg-[#5B8267] text-white"
                    : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <span className="flex items-center gap-1.5">
                  <Headphones className="w-3.5 h-3.5" />
                  Đa Phương Tiện (Nghe, Ảnh, Video)
                </span>
                {activePreset === "multimodal" && <Check className="w-3 h-3" />}
              </button>

              <button
                type="button"
                onClick={() => handleLoadPreset("3")}
                className={cn(
                  "w-full text-left px-2.5 py-1.5 rounded-xl font-bold flex items-center justify-between transition-colors cursor-pointer",
                  activePreset === "3"
                    ? "bg-[#5B8267] text-white"
                    : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <span>Bộ 3 câu trắc nghiệm</span>
                {activePreset === "3" && <Check className="w-3 h-3" />}
              </button>

              <button
                type="button"
                onClick={() => handleLoadPreset("18")}
                className={cn(
                  "w-full text-left px-2.5 py-1.5 rounded-xl font-bold flex items-center justify-between transition-colors cursor-pointer",
                  activePreset === "18"
                    ? "bg-[#5B8267] text-white"
                    : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <span>Bộ 18 câu đầy đủ</span>
                {activePreset === "18" && <Check className="w-3 h-3" />}
              </button>
            </div>
          </div>

          <div className="h-px bg-slate-100 dark:bg-slate-800" />

          {/* Nhóm 2: Chế độ kiểm tra */}
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-2 py-1">
              Chế độ kiểm tra
            </div>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setViewMode("summary");
                  setIsDropdownOpen(false);
                }}
                className={cn(
                  "w-full text-left px-2.5 py-1.5 rounded-xl font-bold flex items-center justify-between transition-colors cursor-pointer",
                  viewMode === "summary"
                    ? "bg-slate-800 text-white dark:bg-slate-700"
                    : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <span className="flex items-center gap-1.5">
                  <FileCheck2 className="w-3.5 h-3.5" />
                  Xem Tổng Kết (Summary)
                </span>
                {viewMode === "summary" && <Check className="w-3 h-3" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setViewMode("live_card");
                  setIsDropdownOpen(false);
                }}
                className={cn(
                  "w-full text-left px-2.5 py-1.5 rounded-xl font-bold flex items-center justify-between transition-colors cursor-pointer",
                  viewMode === "live_card"
                    ? "bg-slate-800 text-white dark:bg-slate-700"
                    : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <span className="flex items-center gap-1.5">
                  <Gamepad2 className="w-3.5 h-3.5 text-emerald-400" />
                  Làm Thử Trực Tiếp (Live Card)
                </span>
                {viewMode === "live_card" && <Check className="w-3 h-3" />}
              </button>
            </div>
          </div>

          <div className="h-px bg-slate-100 dark:bg-slate-800" />

          {/* Nhóm 3: Tác vụ chuyển hướng & Tải lại */}
          <div className="space-y-0.5 pt-0.5">
            <button
              type="button"
              onClick={() => handleRestart("All")}
              className="w-full text-left px-2.5 py-1.5 rounded-xl font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Tải lại dữ liệu mẫu</span>
            </button>

            <Link
              href="/srs/quiz"
              className="w-full text-left px-2.5 py-1.5 rounded-xl font-medium text-[#5B8267] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Vào bài Quiz thật</span>
            </Link>

            <Link
              href="/srs"
              className="w-full text-left px-2.5 py-1.5 rounded-xl font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay về Sổ tay SRS</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="w-full h-full flex flex-col min-h-0">
      {/* KHÔNG CÒN THANH BANNER TRÊN ĐẦU GÂY CHIẾM DIỆN TÍCH. TOÀN BỘ DIỆN TÍCH DÀNH CHO QUIZ */}
      {viewMode === "summary" ? (
        /* CHẾ ĐỘ 1: XEM TỔNG KẾT BÀI QUIZ (Giao diện 4 thẻ chuẩn hóa, Dropdown Demo đặt gần chữ Khá tốt) */
        <QuizSummary
          result={sessionResult}
          onRestart={() => handleRestart("All")}
          onRetryMistakes={() => handleRestart("MistakesOnly")}
          headerExtra={renderDemoDropdown()}
        />
      ) : (
        /* CHẾ ĐỘ 2: LÀM THỬ TRỰC TIẾP TỪNG DẠNG CÂU HỎI (Interactive Live Card) */
        <div className="w-full h-full max-w-4xl mx-auto flex flex-col space-y-3 min-h-0 py-2">
          {/* Step navigation bar */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs shrink-0 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">
                Câu hỏi {liveIndex + 1} / {sessionResult.updatedQuestions.length}:
              </span>
              <span className="text-xs font-extrabold text-[#5B8267] bg-[#5B8267]/10 px-2 py-0.5 rounded-full">
                {currentLiveQuestion?.questionType}
              </span>
            </div>

            {/* Pagination Dots */}
            <div className="flex items-center gap-1.5">
              {sessionResult.updatedQuestions.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setLiveIndex(idx);
                    setIsLiveAnswered(false);
                    setLiveSelectedAnswer("");
                  }}
                  className={cn(
                    "w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center",
                    idx === liveIndex
                      ? "bg-[#5B8267] text-white shadow-2xs scale-105"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                  )}
                >
                  {idx + 1}
                </button>
              ))}
            </div>

            {/* Dropdown Menu điều khiển cũng có sẵn ở chế độ Live Card */}
            <div>{renderDemoDropdown()}</div>
          </div>

          {/* Render Live Quiz Card */}
          {currentLiveQuestion && (
            <div className="flex-1 min-h-0 flex flex-col">
              <QuizQuestionCard
                key={currentLiveQuestion.id}
                question={currentLiveQuestion}
                selectedOptionId={liveSelectedAnswer}
                isAnswered={isLiveAnswered}
                onSelectOption={handleLiveSelectOption}
              />
            </div>
          )}

          {/* Bottom Live Action Controls */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xs shrink-0">
            <button
              type="button"
              disabled={liveIndex === 0}
              onClick={handleLivePrev}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Câu trước</span>
            </button>

            <div className="flex items-center gap-2">
              {!isLiveAnswered ? (
                <button
                  type="button"
                  onClick={handleLiveSubmit}
                  className="px-5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white font-bold text-xs shadow-2xs transition-transform active:scale-95 cursor-pointer"
                >
                  Kiểm tra câu trả lời
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleLiveNext}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white font-bold text-xs shadow-2xs transition-transform active:scale-95 cursor-pointer"
                >
                  <span>
                    {liveIndex < sessionResult.updatedQuestions.length - 1
                      ? "Câu tiếp theo"
                      : "Xem Tổng Kết"}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
