export function extractYouTubeVideoId(url?: string | null): string | null {
  const trimmed = (url || "").trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");

    if (host === "youtu.be") {
      const seg = parsed.pathname.split("/").filter(Boolean)[0];
      if (seg && /^[a-zA-Z0-9_-]{11}$/.test(seg)) return seg;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const vParam = parsed.searchParams.get("v");
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;

      const pathParts = parsed.pathname.split("/").filter(Boolean);
      if (
        pathParts.length >= 2 &&
        ["embed", "shorts", "live", "v"].includes(pathParts[0]) &&
        /^[a-zA-Z0-9_-]{11}$/.test(pathParts[1])
      ) {
        return pathParts[1];
      }
    }
  } catch {
    // Fall back to regex for partial/unusual URL strings
  }

  const match = trimmed.match(
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts|live)\/|.*[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i
  );
  return match ? match[1] : null;
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export function normalizeYouTubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function secondsToTimeSpanString(totalSeconds: number): string {
  const total = Math.max(0, Math.round(totalSeconds || 0));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function isPositiveTimeSpan(value?: string | null): boolean {
  const trimmed = (value || "").trim();
  if (!trimmed) return false;
  const parts = trimmed.split(":").map((part) => Number(part));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return false;
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2] > 0;
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1] > 0;
  }
  return parts.length === 1 && parts[0] > 0;
}

export async function fetchYouTubeDurationSeconds(
  videoId: string,
  signal?: AbortSignal
): Promise<number> {
  if (!videoId) return 0;
  try {
    const res = await fetch(
      `/api/youtube/frame?videoId=${encodeURIComponent(videoId)}&metaOnly=1`,
      { signal, cache: "no-store" }
    );
    if (!res.ok) return 0;
    const data = await res.json();
    const sec = Number(data?.durationSeconds);
    return Number.isFinite(sec) && sec > 0 ? Math.round(sec) : 0;
  } catch {
    return 0;
  }
}

export async function ensurePositiveDurationTimeSpan(params: {
  formattedDuration: string;
  youtubeVideoId?: string | null;
  isYoutubeMode: boolean;
}): Promise<string | null> {
  if (isPositiveTimeSpan(params.formattedDuration)) {
    return params.formattedDuration;
  }
  if (params.isYoutubeMode && params.youtubeVideoId) {
    const detectedSec = await fetchYouTubeDurationSeconds(params.youtubeVideoId);
    if (detectedSec > 0) {
      return secondsToTimeSpanString(detectedSec);
    }
  }
  return null;
}

export interface YouTubeOEmbedMetadata {
  title?: string;
  authorName?: string;
  thumbnailUrl?: string;
}

export async function fetchYouTubeOEmbedMetadata(
  youtubeUrl: string,
  signal?: AbortSignal
): Promise<YouTubeOEmbedMetadata | null> {
  try {
    const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      youtubeUrl
    )}&format=json`;
    const res = await fetch(endpoint, { signal });
    if (!res.ok) return null;
    const data = await res.json();
    return {
      title: typeof data?.title === "string" ? data.title : undefined,
      authorName:
        typeof data?.author_name === "string" ? data.author_name : undefined,
      thumbnailUrl:
        typeof data?.thumbnail_url === "string"
          ? data.thumbnail_url
          : undefined,
    };
  } catch {
    return null;
  }
}

export async function fetchYouTubeThumbnailAsFile(
  videoId: string
): Promise<File | null> {
  const candidates = [
    `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
    `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  ];

  for (const url of candidates) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const blob = await res.blob();
      if (!blob.size || blob.size < 1000) continue;
      return new File([blob], `youtube-${videoId}.jpg`, {
        type: blob.type || "image/jpeg",
      });
    } catch {
      // Try next resolution or fall back gracefully
    }
  }
  return null;
}

export function sliceYouTubeStoryboardFrame(params: {
  spriteDataUrl: string;
  col: number;
  row: number;
  cellWidth: number;
  cellHeight: number;
}): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const sx = Math.max(0, Math.round(params.col * params.cellWidth));
        const sy = Math.max(0, Math.round(params.row * params.cellHeight));
        const sw = Math.max(
          1,
          Math.min(params.cellWidth, img.naturalWidth - sx)
        );
        const sh = Math.max(
          1,
          Math.min(params.cellHeight, img.naturalHeight - sy)
        );

        const scaleFactor = sw < 960 ? 960 / sw : 1;
        const outW = Math.round(sw * scaleFactor);
        const outH = Math.round(sh * scaleFactor);

        const canvas = document.createElement("canvas");
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
        resolve(canvas.toDataURL("image/jpeg", 0.94));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = params.spriteDataUrl;
  });
}

async function dataUrlToJpegFile(
  dataUrl: string,
  fileName: string
): Promise<File | null> {
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    if (!blob.size) return null;
    return new File([blob], fileName, { type: blob.type || "image/jpeg" });
  } catch {
    return null;
  }
}

export async function captureYouTubeFrameAsFile(params: {
  videoId: string;
  currentTimeSeconds: number;
  durationSeconds?: number;
}): Promise<{ file: File; previewUrl: string } | null> {
  if (!params.videoId) return null;

  try {
    const query = new URLSearchParams({
      videoId: params.videoId,
      t: String(Math.max(0, Math.floor(params.currentTimeSeconds || 0))),
    });
    if (params.durationSeconds && params.durationSeconds > 0) {
      query.set("duration", String(Math.round(params.durationSeconds)));
    }

    const res = await fetch(`/api/youtube/frame?${query.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.source === "storyboard" && data?.spriteDataUrl) {
        const slicedUrl = await sliceYouTubeStoryboardFrame({
          spriteDataUrl: data.spriteDataUrl,
          col: Number(data.col) || 0,
          row: Number(data.row) || 0,
          cellWidth: Number(data.cellWidth) || 160,
          cellHeight: Number(data.cellHeight) || 90,
        });
        if (slicedUrl) {
          const file = await dataUrlToJpegFile(
            slicedUrl,
            `thumb-${Date.now()}.jpg`
          );
          if (file) {
            return { file, previewUrl: URL.createObjectURL(file) };
          }
        }
      }
    }
  } catch {
    // Fall back to YouTube thumbnail below if storyboard fetch fails
  }

  const fallbackThumb = await fetchYouTubeThumbnailAsFile(params.videoId);
  if (fallbackThumb) {
    return {
      file: fallbackThumb,
      previewUrl: URL.createObjectURL(fallbackThumb),
    };
  }
  return null;
}

export function captureHtmlVideoFrameAsFile(
  video: HTMLVideoElement
): Promise<{ file: File; previewUrl: string } | null> {
  return new Promise((resolve) => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(null);
            return;
          }
          const file = new File([blob], `thumb-${Date.now()}.jpg`, {
            type: "image/jpeg",
          });
          resolve({ file, previewUrl: URL.createObjectURL(file) });
        },
        "image/jpeg",
        0.92
      );
    } catch {
      resolve(null);
    }
  });
}

export async function captureUploadPreviewFrame(params: {
  youtubeVideoId?: string | null;
  currentTimeSeconds?: number;
  durationSeconds?: number;
  videoEl?: HTMLVideoElement | null;
}): Promise<{ file: File; previewUrl: string } | null> {
  if (params.youtubeVideoId) {
    return captureYouTubeFrameAsFile({
      videoId: params.youtubeVideoId,
      currentTimeSeconds: params.currentTimeSeconds ?? 0,
      durationSeconds: params.durationSeconds ?? 0,
    });
  }
  if (params.videoEl) {
    return captureHtmlVideoFrameAsFile(params.videoEl);
  }
  return null;
}
