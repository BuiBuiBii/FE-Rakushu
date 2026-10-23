"use client";

import React, { useEffect, useCallback } from "react";
import { Activity } from "lucide-react";
import { SubtitleCue } from "./types";

interface AudioWaveformCanvasProps {
  canvasRef: React.RefObject<HTMLCanvasElement>;
  duration: number;
  currentTime: number;
  cues: SubtitleCue[];
  activeCueId: string | null;
  onWaveformClick: (e: React.MouseEvent<HTMLCanvasElement>) => void;
}

export function AudioWaveformCanvas({
  canvasRef,
  duration,
  currentTime,
  cues,
  activeCueId,
  onWaveformClick,
}: AudioWaveformCanvasProps) {
  const drawWaveform = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || duration <= 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // Background grid lines
    ctx.fillStyle = "#151f28";
    ctx.fillRect(0, 0, width, height);

    // Draw Subtitle Cue Range Highlighting
    cues.forEach((cue) => {
      const startX = (cue.startTime / duration) * width;
      const endX = (cue.endTime / duration) * width;
      const cueWidth = Math.max(endX - startX, 2);

      const isActive = cue.id === activeCueId;
      ctx.fillStyle = isActive ? "rgba(91, 130, 103, 0.28)" : "rgba(46, 144, 217, 0.12)";
      ctx.fillRect(startX, 0, cueWidth, height);

      // Cue boundary line
      ctx.strokeStyle = isActive ? "#5B8267" : "rgba(255, 255, 255, 0.2)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(startX, 0);
      ctx.lineTo(startX, height);
      ctx.moveTo(endX, 0);
      ctx.lineTo(endX, height);
      ctx.stroke();
    });

    // Waveform simulation bars
    const totalBars = 160;
    const barWidth = width / totalBars;
    const centerY = height / 2;

    for (let i = 0; i < totalBars; i++) {
      const x = i * barWidth;
      const progress = i / totalBars;
      const isPastPlayhead = progress <= currentTime / duration;

      // Realistic pseudo audio envelope
      const seed = Math.sin(i * 0.3) * Math.cos(i * 0.15);
      const amplitude = Math.max(0.12, Math.abs(seed)) * (height * 0.75);

      ctx.fillStyle = isPastPlayhead ? "#5B8267" : "#475569";
      ctx.fillRect(x + 1, centerY - amplitude / 2, barWidth - 2, amplitude);
    }

    // Playhead line
    const playheadX = (currentTime / duration) * width;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(playheadX, 0);
    ctx.lineTo(playheadX, height);
    ctx.stroke();

    // Playhead head icon
    ctx.fillStyle = "#5B8267";
    ctx.beginPath();
    ctx.arc(playheadX, 6, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }, [cues, activeCueId, currentTime, duration, canvasRef]);

  useEffect(() => {
    drawWaveform();
  }, [drawWaveform]);

  return (
    <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-2">
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-[#5B8267]" />
          Waveform âm thanh &amp; Mốc phân đoạn (Nhấp để tua nhanh)
        </span>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#5B8267]/40 border border-[#5B8267]" />
            Phân đoạn đang chọn
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#2E90D9]/20 border border-[#2E90D9]/40" />
            Các cue khác
          </span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={900}
        height={90}
        onClick={onWaveformClick}
        className="w-full h-24 rounded-xl cursor-crosshair border border-slate-200 dark:border-slate-800/80 bg-[#151f28]"
      />
    </div>
  );
}
