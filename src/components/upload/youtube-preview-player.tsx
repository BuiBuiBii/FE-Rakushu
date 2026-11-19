"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Loader2, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { getYouTubeThumbnailUrl } from "@/lib/youtube";

interface YouTubePreviewPlayerProps {
  videoId: string;
  title?: string;
  thumbnailUrl?: string;
  onDurationDetected?: (durationSeconds: number) => void;
}

function formatClockTime(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds || 0));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const secs = sec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

/**
 * Trình phát xem trước YouTube tối giản:
 * Ẩn thanh điều khiển mặc định của YouTube (nút liên kết URL, More videos, phụ đề CC, cài đặt)
 * và điều khiển phát/tạm dừng/tua/âm lượng qua YouTube IFrame postMessage API.
 */
export function YouTubePreviewPlayer({
  videoId,
  title,
  thumbnailUrl,
  onDurationDetected,
}: YouTubePreviewPlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const widgetId = useId();
  const isReadyRef = useRef<boolean>(false);
  const pendingPlayOnReadyRef = useRef<boolean>(false);
  const onDurationDetectedRef = useRef(onDurationDetected);
  onDurationDetectedRef.current = onDurationDetected;

  const [origin, setOrigin] = useState<string>("");
  const [playerState, setPlayerState] = useState<number>(-1); // -1: unstarted, 0: ended, 1: playing, 2: paused, 3: buffering
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isSeeking, setIsSeeking] = useState<boolean>(false);
  const [seekDraft, setSeekDraft] = useState<number>(0);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  // Reset state khi đổi videoId
  useEffect(() => {
    isReadyRef.current = false;
    pendingPlayOnReadyRef.current = false;
    setPlayerState(-1);
    setCurrentTime(0);
    setDuration(0);
    setIsMuted(false);
    setIsSeeking(false);
    setSeekDraft(0);
  }, [videoId]);

  const sendCommand = (func: string, args: unknown[] = []) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        JSON.stringify({
          event: "command",
          func,
          args,
          id: widgetId,
          channel: "widget",
        }),
        "*"
      );
    } catch {
      // Bỏ qua lỗi cross-origin postMessage nếu iframe chưa sẵn sàng
    }
  };

  const sendListening = () => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        JSON.stringify({
          event: "listening",
          id: widgetId,
          channel: "widget",
        }),
        "*"
      );
    } catch {
      // Bỏ qua lỗi cross-origin postMessage
    }
  };

  const disableCaptions = () => {
    sendCommand("unloadModule", ["captions"]);
    sendCommand("unloadModule", ["cc"]);
  };

  // Bắt tay listening định kỳ tới khi nhận được phản hồi từ YouTube iframe
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (isReadyRef.current) {
        window.clearInterval(timer);
        return;
      }
      sendListening();
    }, 300);

    return () => window.clearInterval(timer);
  }, [videoId]);

  // Lắng nghe sự kiện từ YouTube iframe (infoDelivery, onReady, onStateChange, onApiChange)
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (typeof event.data !== "string") return;
      if (
        !String(event.origin || "").includes("youtube.com") &&
        !String(event.origin || "").includes("youtube-nocookie.com")
      ) {
        return;
      }

      try {
        const parsed = JSON.parse(event.data);
        if (!parsed || typeof parsed !== "object") return;

        if (
          parsed.event === "onReady" ||
          parsed.event === "initialDelivery" ||
          parsed.event === "infoDelivery"
        ) {
          isReadyRef.current = true;
          if (pendingPlayOnReadyRef.current) {
            pendingPlayOnReadyRef.current = false;
            disableCaptions();
            sendCommand("playVideo");
          }
        }

        if (parsed.event === "onReady" || parsed.event === "onApiChange") {
          disableCaptions();
        }

        const info = parsed.info;
        if (!info || typeof info !== "object") return;

        if (typeof info.duration === "number" && info.duration > 0) {
          setDuration(info.duration);
          onDurationDetectedRef.current?.(info.duration);
        }

        if (typeof info.currentTime === "number" && !isSeeking) {
          setCurrentTime(info.currentTime);
        }

        if (typeof info.muted === "boolean") {
          setIsMuted(info.muted);
        }

        if (typeof info.playerState === "number") {
          setPlayerState(info.playerState);
          if (info.playerState === 1) {
            disableCaptions();
          }
        }
      } catch {
        // Bỏ qua thông điệp không phải JSON từ iframe
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [videoId, isSeeking]);

  const embedUrl = useMemo(() => {
    const params = new URLSearchParams({
      enablejsapi: "1",
      controls: "0",
      rel: "0",
      modestbranding: "1",
      iv_load_policy: "3",
      cc_load_policy: "0",
      disablekb: "1",
      fs: "0",
      playsinline: "1",
    });
    if (origin) {
      params.set("origin", origin);
    }
    return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
  }, [videoId, origin]);

  const isPlaying = playerState === 1;
  const isBuffering = playerState === 3;
  const showPausedOverlay = !isPlaying && !isBuffering;
  const posterUrl = thumbnailUrl || getYouTubeThumbnailUrl(videoId);
  const displayedTime = isSeeking ? seekDraft : currentTime;

  const handleTogglePlay = () => {
    sendListening();
    if (isPlaying || isBuffering) {
      pendingPlayOnReadyRef.current = false;
      sendCommand("pauseVideo");
      setPlayerState(2);
    } else {
      if (!isReadyRef.current) {
        pendingPlayOnReadyRef.current = true;
      }
      disableCaptions();
      sendCommand("playVideo");
      setPlayerState(3);
    }
  };

  const handleToggleMute = () => {
    if (isMuted) {
      sendCommand("unMute");
      setIsMuted(false);
    } else {
      sendCommand("mute");
      setIsMuted(true);
    }
  };

  const handleSeekStart = () => {
    setIsSeeking(true);
    setSeekDraft(currentTime);
  };

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    if (isSeeking) {
      setSeekDraft(next);
    } else {
      handleSeekCommit(next);
    }
  };

  const handleSeekCommit = (targetSeconds: number) => {
    setCurrentTime(targetSeconds);
    setIsSeeking(false);
    sendCommand("seekTo", [targetSeconds, true]);
  };

  return (
    <div className="relative w-full h-full bg-black select-none overflow-hidden group">
      {/* Iframe YouTube tắt controls gốc và chặn tương tác trực tiếp để ẩn nút Copy URL, More videos, CC, Cài đặt */}
      <iframe
        ref={iframeRef}
        key={videoId}
        src={embedUrl}
        title={title || "Xem trước video YouTube"}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        onLoad={() => {
          sendListening();
          sendCommand("addEventListener", ["onStateChange"]);
          sendCommand("addEventListener", ["onApiChange"]);
          disableCaptions();
        }}
        className="w-full h-full border-0 pointer-events-none"
      />

      {/* Lớp click trong suốt phủ lên iframe để Play/Pause mà không mở UI gốc của YouTube */}
      <button
        type="button"
        onClick={handleTogglePlay}
        aria-label={isPlaying ? "Tạm dừng video" : "Phát video"}
        className="absolute inset-0 z-10 w-full h-full cursor-pointer bg-transparent focus:outline-none"
      />

      {/* Lớp phủ khi chưa phát / tạm dừng / kết thúc: che hoàn toàn khung "More videos" & nút liên kết URL của YouTube */}
      {showPausedOverlay && (
        <div
          onClick={handleTogglePlay}
          className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/75 cursor-pointer"
        >
          <img
            src={posterUrl}
            alt={title || "YouTube preview"}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div className="relative z-10 w-14 h-14 rounded-full bg-white/95 hover:bg-white text-slate-900 shadow-2xl flex items-center justify-center transition-transform group-hover:scale-105">
            <Play className="w-6 h-6 fill-slate-900 ml-0.5" />
          </div>
        </div>
      )}

      {/* Trạng thái đang tải khi bắt đầu phát */}
      {isBuffering && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/25">
          <div className="w-11 h-11 rounded-full bg-black/60 text-white flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        </div>
      )}

      {/* Thanh điều khiển tối giản: chỉ giữ Phát/Tạm dừng, Thanh tua, Thời gian và Âm lượng */}
      <div className="absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-3 pt-5 pb-2.5 flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleTogglePlay}
          className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          title={isPlaying ? "Tạm dừng" : "Phát video"}
        >
          {isPlaying ? (
            <Pause className="w-3.5 h-3.5 fill-white" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
          )}
        </button>

        <span className="text-[11px] font-mono text-white/90 tabular-nums shrink-0">
          {formatClockTime(displayedTime)} / {formatClockTime(duration)}
        </span>

        <input
          type="range"
          min={0}
          max={duration > 0 ? duration : 100}
          step={0.5}
          value={duration > 0 ? Math.min(displayedTime, duration) : 0}
          disabled={duration <= 0}
          onMouseDown={handleSeekStart}
          onTouchStart={handleSeekStart}
          onChange={handleSeekChange}
          onMouseUp={(e) => handleSeekCommit(Number(e.currentTarget.value))}
          onTouchEnd={(e) => handleSeekCommit(Number(e.currentTarget.value))}
          className="flex-1 h-1.5 accent-[#5B8267] cursor-pointer disabled:opacity-40"
          aria-label="Tua thời gian video"
        />

        <button
          type="button"
          onClick={handleToggleMute}
          className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          title={isMuted ? "Bật âm thanh" : "Tắt âm thanh"}
        >
          {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}
