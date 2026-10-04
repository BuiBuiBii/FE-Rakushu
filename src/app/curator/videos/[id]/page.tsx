// src/app/curator/videos/[id]/page.tsx
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

// Simple mock video data – in a real app this would be fetched by the video id
interface Video {
  id: string;
  title: string;
  duration: string; // formatted "mm:ss"
  src: string; // URL to mp4 file
  thumbnailUrl: string;
}

const mockVideoMap: Record<string, Video> = {
  v1: {
    id: "v1",
    title: "Anime Episode 1",
    duration: "12:34",
    src: "/placeholder.mp4",
    thumbnailUrl: "/placeholder.png",
  },
  v2: {
    id: "v2",
    title: "NHK News 2023-09-01",
    duration: "05:20",
    src: "/placeholder.mp4",
    thumbnailUrl: "/placeholder.png",
  },
  v3: {
    id: "v3",
    title: "Vlog: Tokyo Street",
    duration: "08:45",
    src: "/placeholder.mp4",
    thumbnailUrl: "/placeholder.png",
  },
};

// Mock bunsetsu & token data for a subtitle cue
interface Token {
  surface: string;
  furigana: string;
  upos: string; // Universal POS
  pos: string; // Japanese POS
}

interface Bunsetsu {
  surface: string;
  tokens: Token[];
  head: string; // head token surface
  relation: string; // dependency relation (e.g., nsubj, obj, root)
}

// Example data for one cue – in a real app this would be per‑cue
const mockBunsetsu: Bunsetsu[] = [
  {
    surface: "私は",
    tokens: [
      { surface: "私", furigana: "わたし", upos: "PRON", pos: "noun" },
      { surface: "は", furigana: "は", upos: "ADP", pos: "particle" },
    ],
    head: "は",
    relation: "nsubj",
  },
  {
    surface: "猫が",
    tokens: [
      { surface: "猫", furigana: "ねこ", upos: "NOUN", pos: "noun" },
      { surface: "が", furigana: "が", upos: "ADP", pos: "particle" },
    ],
    head: "が",
    relation: "obj",
  },
  {
    surface: "好きです",
    tokens: [
      { surface: "好き", furigana: "すき", upos: "ADJ", pos: "adjective" },
      { surface: "です", furigana: "です", upos: "AUX", pos: "auxiliary" },
    ],
    head: "好き",
    relation: "root",
  },
];

export default function CuratorStudioPage() {
  const { id } = useParams() as { id: string };
  const [video, setVideo] = useState<Video | null>(null);
  const [loading, setLoading] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Modal state for inspector
  const [showInspector, setShowInspector] = useState(false);

  // Simulate async fetch of video metadata
  useEffect(() => {
    const timer = setTimeout(() => {
      const v = mockVideoMap[id];
      if (v) setVideo(v);
      setLoading(false);
    }, 500);
    return () => clearTimeout(timer);
  }, [id]);

  // Draw a dummy waveform once video data is ready
  useEffect(() => {
    if (!loading && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const width = canvas.width;
      const height = canvas.height;
      const points = 200;
      const step = width / points;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#5B8267";
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      for (let i = 0; i <= points; i++) {
        const x = i * step;
        const y = height / 2 + (Math.random() - 0.5) * (height * 0.8);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height / 2);
      ctx.fill();
    }
  }, [loading]);

  // Sync playhead with canvas (simple demo)
  useEffect(() => {
    const videoEl = videoRef.current;
    const canvas = canvasRef.current;
    if (!videoEl || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const width = canvas.width;
    const height = canvas.height;
    const updatePlayhead = () => {
      const progress = videoEl.currentTime / videoEl.duration;
      // Redraw waveform background
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#5B8267";
      ctx.fillRect(0, 0, width, height);
      // Draw playhead line
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(progress * width, 0);
      ctx.lineTo(progress * width, height);
      ctx.stroke();
    };
    videoEl.addEventListener("timeupdate", updatePlayhead);
    return () => videoEl.removeEventListener("timeupdate", updatePlayhead);
  }, []);

  return (
    <div className="p-4 space-y-6 bg-white dark:bg-[#0e161e] min-h-screen">
      {/* Header */}
      <div className="flex items-center space-x-4 mb-4">
        <Link href="/curator/videos">
          <a className="text-slate-600 dark:text-slate-300 hover:underline">← Quay lại danh sách</a>
        </Link>
        <h1 className="text-xl font-semibold text-slate-800 dark:text-white flex-1">
          {loading ? "Loading…" : video?.title}
        </h1>
        <span className="text-sm text-slate-600 dark:text-slate-300">
          {loading ? "--:--" : video?.duration}
        </span>
        <button className="rounded-md border border-[#5B8267] px-2 py-1 text-sm text-[#5B8267] hover:bg-[#5B8267]/10">
          Lưu
        </button>
        <button className="rounded-md border border-[#5B8267] px-2 py-1 text-sm text-[#5B8267] hover:bg-[#5B8267]/10">
          Xuất
        </button>
      </div>

      {/* Layout: two columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left column – video player + waveform */}
        <div className="space-y-4">
          {loading ? (
            <div className="w-full h-64 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
          ) : (
            <video
              ref={videoRef}
              src={video?.src}
              controls
              className="w-full rounded-lg shadow"
            />
          )}
          {/* Waveform canvas */}
          {loading ? (
            <div className="w-full h-24 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
          ) : (
            <canvas
              ref={canvasRef}
              width={800}
              height={100}
              className="w-full h-24 bg-slate-100 dark:bg-slate-800 rounded"
            />
          )}
        </div>

        {/* Right column – subtitle cue list */}
        <div className="space-y-2">
          <h2 className="text-lg font-medium text-slate-700 dark:text-slate-200">Danh sách phụ đề</h2>
          {loading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex justify-between p-2 bg-slate-200 dark:bg-slate-700 rounded animate-pulse">
                  <div className="w-1/3 h-4 bg-slate-300 dark:bg-slate-600 rounded" />
                  <div className="w-2/3 h-4 bg-slate-300 dark:bg-slate-600 rounded" />
                </div>
              ))}
            </div>
          ) : (
            <ul className="space-y-2">
              <li className="p-2 border border-slate-200 dark:border-slate-700 rounded flex justify-between items-center">
                <span className="font-medium">00:00 – 00:05</span>: <span>こんにちは、皆さん。</span>
                <button
                  onClick={() => setShowInspector(true)}
                  className="text-sm text-[#5B8267] hover:underline"
                >
                  Xem phân tích
                </button>
              </li>
              <li className="p-2 border border-slate-200 dark:border-slate-700 rounded flex justify-between items-center">
                <span className="font-medium">00:06 – 00:10</span>: <span>今日は日本語の勉強をします。</span>
                <button
                  onClick={() => setShowInspector(true)}
                  className="text-sm text-[#5B8267] hover:underline"
                >
                  Xem phân tích
                </button>
              </li>
            </ul>
          )}
        </div>
      </div>

      {/* Bunsetsu & Token Inspector Modal */}
      {showInspector && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-[#0e161e] rounded-lg w-11/12 max-w-2xl p-6 overflow-y-auto shadow-lg">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold text-slate-800 dark:text-white">Phân tích Bunsetsu & Token</h3>
              <button onClick={() => setShowInspector(false)} className="text-xl text-slate-600 dark:text-slate-300">✕</button>
            </div>
            {/* List of Bunsetsu */}
            <div className="space-y-4">
              {mockBunsetsu.map((bun, idx) => (
                <div key={idx} className="border border-slate-200 dark:border-slate-700 rounded p-3">
                  <div className="font-medium text-slate-700 dark:text-slate-200">Bunsetsu: {bun.surface}</div>
                  <div className="mt-2">
                    <table className="w-full text-sm text-left text-slate-600 dark:text-slate-300">
                      <thead className="bg-slate-100 dark:bg-slate-800">
                        <tr>
                          <th className="px-2 py-1">Token</th>
                          <th className="px-2 py-1">Furigana</th>
                          <th className="px-2 py-1">UPOS</th>
                          <th className="px-2 py-1">POS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bun.tokens.map((tok, ti) => (
                          <tr key={ti} className="border-t border-slate-200 dark:border-slate-800">
                            <td className="px-2 py-1">{tok.surface}</td>
                            <td className="px-2 py-1">{tok.furigana}</td>
                            <td className="px-2 py-1">{tok.upos}</td>
                            <td className="px-2 py-1">{tok.pos}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    Relation: <span className="font-medium">{bun.relation}</span> (head: {bun.head})
                  </div>
                  {/* Simple dependency visualizer */}
                  {bun.relation !== "root" && (
                    <div className="mt-1 flex items-center text-xs text-slate-600 dark:text-slate-300">
                      <svg width="20" height="20" className="mr-1"><circle cx="10" cy="10" r="5" fill="#5B8267"/></svg>
                      <span>{bun.head} ← {bun.relation}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
