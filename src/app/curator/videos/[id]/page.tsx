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

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Giả lập nạp dữ liệu chi tiết video và audio assets
  useEffect(() => {
    const timer = setTimeout(() => {
      const data = mockStudioVideos[videoId] || mockStudioVideos["v1"];
      setVideoMeta(data);
      setDuration(data.durationSeconds);
      setLoading(false);
    }, 450);

    return () => clearTimeout(timer);
  }, [videoId]);

  // Vẽ biểu đồ sóng âm (Waveform Canvas mô phỏng biên độ 16kHz)
  useEffect(() => {
    if (loading || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // Vẽ nền trục thời gian
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 0, width, height);

    // Vẽ các vạch sóng âm đối xứng (Matcha #5B8267)
    const barCount = 140;
    const barWidth = width / barCount;
    const centerY = height / 2;

    for (let i = 0; i < barCount; i++) {
      // Giả lập biên độ sin kết hợp nhiễu ngẫu nhiên
      const seed = Math.sin(i * 0.18) * 0.4 + Math.cos(i * 0.35) * 0.3 + 0.3;
      const amplitude = Math.max(0.12, Math.min(0.95, seed)) * (height * 0.42);

      const x = i * barWidth;
      const progress = (i / barCount) * duration;
      const isPast = progress <= currentTime;

      ctx.fillStyle = isPast ? "#5B8267" : "#475569";
      ctx.fillRect(x + 1, centerY - amplitude, barWidth - 1.5, amplitude * 2);
    }

    // Vẽ đường kim chỉ thời gian hiện tại (Playhead)
    const playheadX = duration > 0 ? (currentTime / duration) * width : 0;
    ctx.strokeStyle = "#e11d48";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(playheadX, 0);
    ctx.lineTo(playheadX, height);
    ctx.stroke();
  }, [loading, currentTime, duration]);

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

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 10);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${ms}`;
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
              Kênh: {videoMeta?.channelName || "---"} • Thời lượng: {videoMeta?.durationFormatted || "--:--"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300">
            Lưu thay đổi
          </button>
          <button className="px-3 py-1.5 text-xs font-semibold rounded-md bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-colors">
            Phê duyệt video
          </button>
        </div>
      </div>

      {/* Main Studio 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Video Player & Audio Waveform Timeline */}
        <div className="lg:col-span-7 space-y-4">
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
                Dạng sóng âm Audio (16kHz WAV ASR Whisper)
              </span>
              <div className="text-xs font-mono font-semibold text-[#5B8267]">
                {formatSeconds(currentTime)} / {formatSeconds(duration)}
              </div>
            </div>

            {loading ? (
              <div className="w-full h-24 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            ) : (
              <canvas
                ref={canvasRef}
                width={700}
                height={96}
                className="w-full h-24 rounded bg-slate-950 cursor-pointer shadow-inner"
              />
            )}

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <button
                  onClick={togglePlay}
                  className="px-3 py-1 text-xs font-medium rounded bg-[#5B8267]/15 hover:bg-[#5B8267]/25 text-[#5B8267] border border-[#5B8267]/40"
                >
                  {isPlaying ? "Tạm dừng (Space)" : "Phát video (Space)"}
                </button>
              </div>
              <span className="text-[11px] text-slate-500">
                Nhấp chuột lên thanh sóng âm để nhảy thời gian
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Subtitle Cue List */}
        <div className="lg:col-span-5 flex flex-col space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Danh sách câu phụ đề ({videoMeta?.initialCues.length || 0})
            </h2>
            <span className="text-xs text-slate-500">
              Nhật - Việt song ngữ
            </span>
          </div>

          <div className="flex-1 max-h-[620px] overflow-y-auto space-y-3 pr-1">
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
            ) : (
              videoMeta?.initialCues.map((cue) => (
                <div
                  key={cue.id}
                  className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-sm hover:border-[#5B8267]/50 transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-medium text-slate-500 dark:text-slate-400">
                      #{cue.cueIndex} [{formatSeconds(cue.startTime)} - {formatSeconds(cue.endTime)}]
                    </span>
                    <span className="text-[11px] px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-mono">
                      ASR {Math.round((cue.confidenceScore || 0) * 100)}%
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-100 font-japanese leading-relaxed">
                    {cue.textJa}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {cue.textVi}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
