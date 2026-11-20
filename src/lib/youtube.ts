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
