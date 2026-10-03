"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CuratorSubtitleCue } from "@/types/curator";

interface StudioVideoMeta {
  id: string;
  title: string;
  channelName: string;
  durationFormatted: string;
  durationSeconds: number;
  proficiencyLevel: "N5" | "N4" | "N3" | "N2" | "N1";
  videoUrl: string;
  status: "pending" | "in_review" | "approved";
  initialCues: CuratorSubtitleCue[];
}

const mockStudioVideos: Record<string, StudioVideoMeta> = {
  v1: {
    id: "v1",
    title: "Anime Shingeki no Kyojin - Phân đoạn hội thoại trinh sát đoàn",
    channelName: "NHK Anime World",
    durationFormatted: "02:15",
    durationSeconds: 135,
    proficiencyLevel: "N3",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    status: "in_review",
    initialCues: [
      {
        id: "cue-1",
        cueIndex: 1,
        startTime: 1.2,
        endTime: 4.8,
        duration: 3.6,
        textJa: "みなさん、こんにちは。今日の作戦について説明します。",
        textVi: "Xin chào mọi người. Tôi sẽ giải thích về chiến dịch ngày hôm nay.",
        bunsetsuList: [],
        confidenceScore: 0.96,
      },
      {
        id: "cue-2",
        cueIndex: 2,
        startTime: 5.1,
        endTime: 9.3,
        duration: 4.2,
        textJa: "壁の外には未知の危険がたくさん潜んでいます。",
        textVi: "Bên ngoài bức tường ẩn chứa rất nhiều mối nguy hiểm chưa biết trước.",
        bunsetsuList: [],
        confidenceScore: 0.92,
      },
      {
        id: "cue-3",
        cueIndex: 3,
        startTime: 9.8,
        endTime: 14.2,
        duration: 4.4,
        textJa: "しかし、我々の決意が揺らぐことは決してありません。",
        textVi: "Tuy nhiên, quyết tâm của chúng ta nhất định sẽ không hề dao động.",
        bunsetsuList: [],
        confidenceScore: 0.88,
      },
    ],
  },
  v2: {
    id: "v2",
    title: "NHK News Web Easy - Tin tức kinh tế Tokyo tuần qua",
    channelName: "NHK World Japan",
    durationFormatted: "05:20",
    durationSeconds: 320,
    proficiencyLevel: "N2",
    videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    status: "approved",
    initialCues: [
      {
        id: "cue-101",
        cueIndex: 1,
        startTime: 0.5,
        endTime: 3.8,
        duration: 3.3,
        textJa: "東京の市場で新しい技術の発表会が開かれました。",
        textVi: "Một buổi ra mắt công nghệ mới đã được tổ chức tại thị trường Tokyo.",
        bunsetsuList: [],
        confidenceScore: 0.98,
      },
    ],
  },
};

export default function CuratorStudioPage() {
  const params = useParams();
  const videoId = typeof params?.id === "string" ? params.id : "v1";

  const [videoMeta, setVideoMeta] = useState<StudioVideoMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(135);

  // Cue list & timestamp editing states
  const [cues, setCues] = useState<CuratorSubtitleCue[]>([]);
  const [initialCuesSnapshot, setInitialCuesSnapshot] = useState<CuratorSubtitleCue[]>([]);
  const [selectedCueId, setSelectedCueId] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timelineBarRef = useRef<HTMLDivElement>(null);

  // Helper định dạng giây sang mm:ss.s
  const formatSeconds = (sec: number) => {
    if (isNaN(sec) || sec < 0) return "00:00.0";
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 10);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${ms}`;
  };

  // Giả lập nạp dữ liệu video và subtitle cues
  useEffect(() => {
    const timer = setTimeout(() => {
      const data = mockStudioVideos[videoId] || mockStudioVideos["v1"];
      setVideoMeta(data);
      setDuration(data.durationSeconds);
      const cloned = JSON.parse(JSON.stringify(data.initialCues)) as CuratorSubtitleCue[];
      setCues(cloned);
      setInitialCuesSnapshot(JSON.parse(JSON.stringify(cloned)));
      if (cloned.length > 0) setSelectedCueId(cloned[0].id);
      setLoading(false);
    }, 400);

    return () => clearTimeout(timer);
  }, [videoId]);

  // Kiểm tra chồng lấn thời gian (Timestamp overlap detection)
  const cuesWithOverlapStatus = cues.map((cue, index) => {
    let hasOverlap = false;
    let overlapMessage = "";

    // Kiểm tra với câu trước
    if (index > 0) {
      const prevCue = cues[index - 1];
      if (cue.startTime < prevCue.endTime) {
        hasOverlap = true;
        overlapMessage = `Trùng lấn với câu #${prevCue.cueIndex} (${formatSeconds(prevCue.endTime - cue.startTime)}s)`;
      }
    }

    // Kiểm tra tính hợp lệ nội tại (startTime >= endTime)
    if (cue.startTime >= cue.endTime) {
      hasOverlap = true;
      overlapMessage = "Mốc bắt đầu phải nhỏ hơn mốc kết thúc";
    }

    return {
      ...cue,
      hasTimingIssue: hasOverlap || cue.hasTimingIssue,
      overlapMessage,
    };
  });

  const totalTimingIssues = cuesWithOverlapStatus.filter((c) => c.hasTimingIssue).length;
  const isDirty = JSON.stringify(cues) !== JSON.stringify(initialCuesSnapshot);

  // Vẽ biểu đồ sóng âm (Waveform Canvas mô phỏng 16kHz)
  useEffect(() => {
    if (loading || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // Nền waveform dark
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, width, height);

    // Vẽ các dải sóng âm đối xứng (Matcha green #5B8267)
    const barCount = 140;
    const barWidth = width / barCount;
    const centerY = height / 2;

    for (let i = 0; i < barCount; i++) {
      const seed = Math.sin(i * 0.18) * 0.4 + Math.cos(i * 0.35) * 0.3 + 0.3;
      const amplitude = Math.max(0.12, Math.min(0.95, seed)) * (height * 0.42);

      const x = i * barWidth;
      const progress = (i / barCount) * duration;
      const isPast = progress <= currentTime;

      ctx.fillStyle = isPast ? "#5B8267" : "#334155";
      ctx.fillRect(x + 1, centerY - amplitude, barWidth - 1.5, amplitude * 2);
    }

    // Vẽ vùng highlight các câu cue lên sóng âm
    cuesWithOverlapStatus.forEach((cue) => {
      if (duration <= 0) return;
      const startX = (cue.startTime / duration) * width;
      const endX = (cue.endTime / duration) * width;
      const cueWidth = Math.max(2, endX - startX);

      ctx.fillStyle = cue.hasTimingIssue
        ? "rgba(239, 68, 68, 0.25)"
        : cue.id === selectedCueId
        ? "rgba(91, 130, 103, 0.35)"
        : "rgba(91, 130, 103, 0.15)";
      ctx.fillRect(startX, 0, cueWidth, height);

      // Viền mốc bắt đầu / kết thúc
      ctx.strokeStyle = cue.hasTimingIssue
        ? "#ef4444"
        : cue.id === selectedCueId
        ? "#5B8267"
        : "rgba(91, 130, 103, 0.6)";
      ctx.lineWidth = cue.id === selectedCueId ? 1.5 : 1;
      ctx.strokeRect(startX, 0, cueWidth, height);
    });

    // Vẽ kim Playhead màu đỏ
    const playheadX = duration > 0 ? (currentTime / duration) * width : 0;
    ctx.strokeStyle = "#f43f5e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(playheadX, 0);
    ctx.lineTo(playheadX, height);
    ctx.stroke();
  }, [loading, currentTime, duration, cuesWithOverlapStatus, selectedCueId]);

  // Điều khiển Video
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current && videoRef.current.duration) {
      setDuration(videoRef.current.duration);
    }
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  const seekToTime = (timeInSeconds: number) => {
    const clamped = Math.max(0, Math.min(duration, timeInSeconds));
    if (videoRef.current) {
      videoRef.current.currentTime = clamped;
      setCurrentTime(clamped);
    }
  };

  // Tương tác nhấp / kéo trên Waveform
  const handleWaveformClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || duration <= 0) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const targetSec = ratio * duration;
    seekToTime(targetSec);

    // Tự động chọn cue tương ứng nếu click trúng
    const found = cues.find((c) => targetSec >= c.startTime && targetSec <= c.endTime);
    if (found) setSelectedCueId(found.id);
  };

  // Cập nhật timestamp của 1 cue
  const updateCueTimestamp = (id: string, field: "startTime" | "endTime", deltaOrValue: number, isAbsolute = false) => {
    setCues((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        let newVal = isAbsolute ? deltaOrValue : Number((c[field] + deltaOrValue).toFixed(2));
        newVal = Math.max(0, Math.min(duration, newVal));

        const updated = {
          ...c,
          [field]: newVal,
          isEdited: true,
        };
        updated.duration = Number((updated.endTime - updated.startTime).toFixed(2));
        return updated;
      })
    );
    setIsSaved(false);
  };

  // Đặt lại (Undo/Reset) về trạng thái ban đầu
  const handleResetCues = () => {
    setCues(JSON.parse(JSON.stringify(initialCuesSnapshot)));
    setIsSaved(false);
    setNotification("Đã hoàn tác toàn bộ thay đổi mốc thời gian về ban đầu.");
    setTimeout(() => setNotification(null), 3000);
  };

  // Lưu thay đổi
  const handleSave = () => {
    setInitialCuesSnapshot(JSON.parse(JSON.stringify(cues)));
    setIsSaved(true);
    setNotification("Đã lưu thành công các mốc thời gian phụ đề!");
    setTimeout(() => setNotification(null), 3000);
  };

  // Thêm một câu phụ đề mới
  const handleAddCue = () => {
    const lastCue = cues[cues.length - 1];
    const newStart = lastCue ? Number((lastCue.endTime + 0.3).toFixed(2)) : Number(currentTime.toFixed(2));
    const newEnd = Number((newStart + 3.0).toFixed(2));

    const newCue: CuratorSubtitleCue = {
      id: `cue-${Date.now()}`,
      cueIndex: cues.length + 1,
      startTime: newStart,
      endTime: newEnd,
      duration: 3.0,
      textJa: "新しい字幕テキストを入力してください。",
      textVi: "Nhập nội dung phụ đề tiếng Việt...",
      bunsetsuList: [],
      confidenceScore: 1.0,
      isEdited: true,
    };

    setCues([...cues, newCue]);
    setSelectedCueId(newCue.id);
    setIsSaved(false);
  };

  // Xóa câu phụ đề
  const handleDeleteCue = (id: string) => {
    const filtered = cues.filter((c) => c.id !== id).map((c, idx) => ({ ...c, cueIndex: idx + 1 }));
    setCues(filtered);
    if (selectedCueId === id) {
      setSelectedCueId(filtered[0]?.id || null);
    }
    setIsSaved(false);
  };

  return (
    <div className="p-6 space-y-6 bg-slate-50 dark:bg-[#0e161e] min-h-screen text-slate-800 dark:text-slate-100">
      {/* Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center space-x-3">
          <Link
            href="/curator/videos"
            className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
          >
            ← Quay lại danh sách
          </Link>
          <div>
            <h1 className="text-lg font-bold flex items-center gap-2">
              <span>{loading ? "Đang tải dữ liệu studio..." : videoMeta?.title}</span>
              {videoMeta && (
                <span className="text-xs px-2 py-0.5 rounded font-mono font-semibold bg-[#5B8267]/15 text-[#5B8267] border border-[#5B8267]/30">
                  {videoMeta.proficiencyLevel}
                </span>
              )}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kênh: {videoMeta?.channelName || "---"} • Thời lượng: {videoMeta?.durationFormatted || "--:--"} • {cues.length} câu phụ đề
            </p>
          </div>
        </div>

        {/* Action Header Buttons */}
        <div className="flex items-center gap-2">
          {isDirty && (
            <button
              onClick={handleResetCues}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
              title="Khôi phục mốc thời gian ban đầu"
            >
              Hoàn tác (Reset)
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={!isDirty}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
              isDirty
                ? "border-[#5B8267] bg-[#5B8267]/10 text-[#5B8267] hover:bg-[#5B8267]/20 font-semibold"
                : "border-slate-300 dark:border-slate-700 text-slate-400 cursor-not-allowed"
            }`}
          >
            {isSaved ? "Đã lưu ✓" : "Lưu mốc thời gian"}
          </button>
          <button className="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-colors">
            Phê duyệt video
          </button>
        </div>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 rounded-lg text-xs font-medium text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
          <span>{notification}</span>
          <button onClick={() => setNotification(null)} className="text-emerald-600 hover:underline">
            Đóng
          </button>
        </div>
      )}

      {/* Warning Alert if there are overlap issues */}
      {totalTimingIssues > 0 && (
        <div className="p-3 bg-amber-50 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-700 rounded-lg text-xs font-medium text-amber-800 dark:text-amber-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>⚠️ Phát hiện <strong>{totalTimingIssues} câu phụ đề</strong> bị lệch hoặc chồng lấn thời gian. Vui lòng căn chỉnh lại mốc Start/End time.</span>
          </div>
        </div>
      )}

      {/* Main Studio 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Video Player & Audio Waveform Timeline */}
        <div className="lg:col-span-7 space-y-4">
          {/* HTML5 Video Player */}
          <div className="bg-black rounded-lg overflow-hidden shadow border border-slate-800">
            {loading ? (
              <div className="w-full aspect-video bg-slate-900 animate-pulse flex items-center justify-center text-slate-500 text-xs">
                Đang nạp luồng phát video...
              </div>
            ) : (
              <video
                ref={videoRef}
                src={videoMeta?.videoUrl}
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                controls
                className="w-full aspect-video object-contain"
              />
            )}
          </div>

          {/* Waveform Canvas & Playback Controls */}
          <div className="p-4 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#5B8267] animate-ping" />
                Dạng sóng âm Audio (16kHz WAV ASR Whisper) & Trục thời gian
              </span>
              <div className="text-xs font-mono font-semibold text-[#5B8267]">
                {formatSeconds(currentTime)} / {formatSeconds(duration)}
              </div>
            </div>

            {/* Canvas Waveform */}
            {loading ? (
              <div className="w-full h-24 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <div className="space-y-1.5">
                <canvas
                  ref={canvasRef}
                  width={720}
                  height={96}
                  onClick={handleWaveformClick}
                  className="w-full h-24 rounded bg-slate-950 cursor-pointer shadow-inner border border-slate-800"
                  title="Click để nhảy mốc phát hoặc chọn câu phụ đề"
                />

                {/* Dải Timeline Mini Cues hiển thị các đoạn thoại bên dưới sóng âm */}
                <div
                  ref={timelineBarRef}
                  className="w-full h-5 bg-slate-200 dark:bg-slate-950 rounded relative overflow-hidden text-[10px] select-none"
                >
                  {duration > 0 &&
                    cuesWithOverlapStatus.map((cue) => {
                      const leftPct = (cue.startTime / duration) * 100;
                      const widthPct = Math.max(1, ((cue.endTime - cue.startTime) / duration) * 100);
                      const isSelected = cue.id === selectedCueId;

                      return (
                        <div
                          key={cue.id}
                          onClick={() => {
                            setSelectedCueId(cue.id);
                            seekToTime(cue.startTime);
                          }}
                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                          className={`absolute top-0 bottom-0 cursor-pointer border-r border-black/20 flex items-center justify-center font-mono font-bold truncate px-0.5 transition-all ${
                            cue.hasTimingIssue
                              ? "bg-rose-500/80 text-white"
                              : isSelected
                              ? "bg-[#5B8267] text-white z-10 ring-1 ring-white"
                              : "bg-[#5B8267]/30 hover:bg-[#5B8267]/50 text-slate-700 dark:text-slate-200"
                          }`}
                          title={`#${cue.cueIndex}: [${formatSeconds(cue.startTime)} - ${formatSeconds(cue.endTime)}]`}
                        >
                          #{cue.cueIndex}
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <button
                  onClick={togglePlay}
                  className="px-3 py-1 text-xs font-medium rounded bg-[#5B8267]/15 hover:bg-[#5B8267]/25 text-[#5B8267] border border-[#5B8267]/40 transition-colors"
                >
                  {isPlaying ? "Tạm dừng (Space)" : "Phát video (Space)"}
                </button>
                <button
                  onClick={() => seekToTime(currentTime - 2)}
                  className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  -2s
                </button>
                <button
                  onClick={() => seekToTime(currentTime + 2)}
                  className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  +2s
                </button>
              </div>
              <span className="text-[11px] text-slate-500">
                Click lên thanh sóng âm hoặc dải câu # để tua nhanh
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Subtitle Cue Timestamp Editor */}
        <div className="lg:col-span-5 flex flex-col space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <span>Trình biên tập Timestamp phụ đề</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 font-mono text-slate-600 dark:text-slate-400">
                {cues.length}
              </span>
            </h2>
            <button
              onClick={handleAddCue}
              className="text-xs px-2.5 py-1 rounded border border-[#5B8267] text-[#5B8267] hover:bg-[#5B8267]/10 font-medium transition-colors"
            >
              + Thêm câu phụ đề
            </button>
          </div>

          {/* Danh sách thẻ Subtitle Cue */}
          <div className="flex-1 max-h-[640px] overflow-y-auto space-y-3 pr-1">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg animate-pulse space-y-2"
                  >
                    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
                    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-5/6" />
                    <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-2/3" />
                  </div>
                ))}
              </div>
            ) : cuesWithOverlapStatus.length === 0 ? (
              <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 space-y-2">
                <p className="text-sm text-slate-500">Chưa có câu phụ đề nào.</p>
                <button
                  onClick={handleAddCue}
                  className="text-xs text-[#5B8267] hover:underline font-semibold"
                >
                  Nhấn vào đây để thêm câu đầu tiên
                </button>
              </div>
            ) : (
              cuesWithOverlapStatus.map((cue) => {
                const isSelected = cue.id === selectedCueId;

                return (
                  <div
                    key={cue.id}
                    onClick={() => setSelectedCueId(cue.id)}
                    className={`p-3.5 bg-white dark:bg-slate-900 rounded-lg border transition-all space-y-2.5 ${
                      cue.hasTimingIssue
                        ? "border-rose-400 dark:border-rose-700 bg-rose-50/20"
                        : isSelected
                        ? "border-[#5B8267] ring-1 ring-[#5B8267]/30 shadow-md"
                        : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    {/* Header câu cue */}
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                          #{cue.cueIndex}
                        </span>
                        {cue.hasTimingIssue && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                            {cue.overlapMessage || "⚠️ Lệch mốc"}
                          </span>
                        )}
                        {cue.isEdited && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                            Đã sửa
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            seekToTime(cue.startTime);
                            if (videoRef.current) videoRef.current.play();
                          }}
                          className="px-2 py-0.5 text-[11px] rounded bg-slate-100 dark:bg-slate-800 hover:bg-[#5B8267]/20 hover:text-[#5B8267] text-slate-600 dark:text-slate-300 font-medium"
                          title="Phát từ mốc bắt đầu của câu này"
                        >
                          ▶ Nghe lại
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteCue(cue.id);
                          }}
                          className="text-slate-400 hover:text-rose-600 text-xs px-1"
                          title="Xóa câu phụ đề này"
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    {/* Bộ chỉnh thời gian trực tiếp (Timestamp Controls) */}
                    <div className="grid grid-cols-2 gap-3 p-2 bg-slate-50 dark:bg-slate-950/60 rounded border border-slate-200 dark:border-slate-800/80 text-xs">
                      {/* Start Time Editor */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>Bắt đầu (Start)</span>
                          <span className="font-mono font-semibold text-[#5B8267]">
                            {formatSeconds(cue.startTime)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              updateCueTimestamp(cue.id, "startTime", -0.1);
                            }}
                            className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 text-[10px]"
                            title="Lùi 0.1s"
                          >
                            -0.1s
                          </button>
                          <input
                            type="number"
                            step="0.1"
                            value={cue.startTime}
                            onChange={(e) => {
                              updateCueTimestamp(cue.id, "startTime", parseFloat(e.target.value) || 0, true);
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="w-full text-center font-mono py-0.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs focus:ring-1 focus:ring-[#5B8267] outline-none"
                          />
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              updateCueTimestamp(cue.id, "startTime", 0.1);
                            }}
                            className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 text-[10px]"
                            title="Tiến 0.1s"
                          >
                            +0.1s
                          </button>
                        </div>
                      </div>

                      {/* End Time Editor */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>Kết thúc (End)</span>
                          <span className="font-mono font-semibold text-[#5B8267]">
                            {formatSeconds(cue.endTime)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              updateCueTimestamp(cue.id, "endTime", -0.1);
                            }}
                            className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 text-[10px]"
                            title="Lùi 0.1s"
                          >
                            -0.1s
                          </button>
                          <input
                            type="number"
                            step="0.1"
                            value={cue.endTime}
                            onChange={(e) => {
                              updateCueTimestamp(cue.id, "endTime", parseFloat(e.target.value) || 0, true);
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="w-full text-center font-mono py-0.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-xs focus:ring-1 focus:ring-[#5B8267] outline-none"
                          />
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              updateCueTimestamp(cue.id, "endTime", 0.1);
                            }}
                            className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 text-[10px]"
                            title="Tiến 0.1s"
                          >
                            +0.1s
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Nội dung câu Nhật - Việt */}
                    <div className="space-y-1 pt-1">
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-100 font-japanese leading-relaxed">
                        {cue.textJa}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {cue.textVi}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
