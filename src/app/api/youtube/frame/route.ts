import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface StoryboardLevel {
  cellWidth: number;
  cellHeight: number;
  totalFrames: number;
  cols: number;
  rows: number;
  intervalMs: number;
  namePattern: string;
  sigh: string;
}

const YOUTUBE_VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

function isAllowedYtImgHost(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return host === "i.ytimg.com" || host.endsWith(".ytimg.com");
  } catch {
    return false;
  }
}

function unescapeJsonString(raw: string): string {
  try {
    return JSON.parse(`"${raw}"`) as string;
  } catch {
    return raw.replace(/\\u0026/g, "&").replace(/\\\//g, "/");
  }
}

function parseStoryboardSpec(spec: string): {
  baseUrl: string;
  levels: StoryboardLevel[];
} | null {
  const parts = spec.split("|").filter(Boolean);
  if (parts.length < 2) return null;

  const baseUrl = parts[0];
  const levels: StoryboardLevel[] = [];

  for (let i = 1; i < parts.length; i += 1) {
    const fields = parts[i].split("#");
    if (fields.length < 8) continue;

    const cellWidth = Number(fields[0]);
    const cellHeight = Number(fields[1]);
    const totalFrames = Number(fields[2]);
    const cols = Number(fields[3]);
    const rows = Number(fields[4]);
    const intervalMs = Number(fields[5]);
    const namePattern = fields[6] || "M$M";
    const sigh = fields.slice(7).join("#");

    if (
      !Number.isFinite(cellWidth) ||
      !Number.isFinite(cellHeight) ||
      !Number.isFinite(totalFrames) ||
      !Number.isFinite(cols) ||
      !Number.isFinite(rows) ||
      cellWidth <= 0 ||
      cellHeight <= 0 ||
      totalFrames <= 0 ||
      cols <= 0 ||
      rows <= 0
    ) {
      continue;
    }

    levels.push({
      cellWidth,
      cellHeight,
      totalFrames,
      cols,
      rows,
      intervalMs: Number.isFinite(intervalMs) ? intervalMs : 0,
      namePattern,
      sigh,
    });
  }

  return levels.length > 0 ? { baseUrl, levels } : null;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const videoId = (searchParams.get("videoId") || "").trim();
    const rawTime = Number(searchParams.get("t") || "0");
    const rawDuration = Number(searchParams.get("duration") || "0");

    if (!YOUTUBE_VIDEO_ID_REGEX.test(videoId)) {
      return NextResponse.json(
        { error: "Invalid YouTube videoId" },
        { status: 400 }
      );
    }

    const tSeconds = Number.isFinite(rawTime) && rawTime >= 0 ? rawTime : 0;

    const watchUrl = `https://www.youtube.com/watch?v=${videoId}&hl=en`;
    const htmlRes = await fetch(watchUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      cache: "no-store",
    });

    if (!htmlRes.ok) {
      if (searchParams.get("metaOnly") === "1") {
        return NextResponse.json(
          { durationSeconds: 0, source: "unavailable" },
          { status: 200 }
        );
      }
      return NextResponse.json({ source: "unavailable" }, { status: 200 });
    }

    const html = await htmlRes.text();
    const lengthMatch = html.match(/"lengthSeconds"\s*:\s*"(\d+)"/);
    const htmlDurationSec = lengthMatch?.[1] ? Number(lengthMatch[1]) : 0;

    if (searchParams.get("metaOnly") === "1") {
      return NextResponse.json(
        { durationSeconds: htmlDurationSec },
        { status: 200 }
      );
    }

    const specMatch = html.match(
      /"playerStoryboardSpecRenderer"\s*:\s*\{\s*"spec"\s*:\s*"((?:[^"\\]|\\.)*)"/
    );
    if (!specMatch?.[1]) {
      return NextResponse.json({ source: "unavailable" }, { status: 200 });
    }
    const effectiveDuration =
      Number.isFinite(rawDuration) && rawDuration > 0
        ? rawDuration
        : htmlDurationSec;

    const rawSpec = unescapeJsonString(specMatch[1]);
    const parsed = parseStoryboardSpec(rawSpec);
    if (!parsed) {
      return NextResponse.json({ source: "unavailable" }, { status: 200 });
    }

    const clampedT =
      effectiveDuration > 0
        ? Math.max(0, Math.min(effectiveDuration, tSeconds))
        : Math.max(0, tSeconds);

    // Thử từ mức phân giải cao nhất xuống thấp nhất
    for (let level = parsed.levels.length - 1; level >= 0; level -= 1) {
      const cfg = parsed.levels[level];
      const framesPerSheet = cfg.cols * cfg.rows;

      let frameIndex = 0;
      if (cfg.intervalMs > 0) {
        frameIndex = Math.round((clampedT * 1000) / cfg.intervalMs);
      } else if (effectiveDuration > 0) {
        frameIndex = Math.floor((clampedT / effectiveDuration) * cfg.totalFrames);
      }
      frameIndex = Math.max(0, Math.min(cfg.totalFrames - 1, frameIndex));

      const sheetIndex = Math.floor(frameIndex / framesPerSheet);
      const indexInSheet = frameIndex % framesPerSheet;
      const row = Math.floor(indexInSheet / cfg.cols);
      const col = indexInSheet % cfg.cols;

      const sheetName = cfg.namePattern.includes("$M")
        ? cfg.namePattern.replace("$M", String(sheetIndex))
        : cfg.namePattern;

      let sheetUrl = parsed.baseUrl
        .replace("$L", String(level))
        .replace("$N", sheetName);

      if (cfg.sigh) {
        sheetUrl += `${sheetUrl.includes("?") ? "&" : "?"}sigh=${cfg.sigh}`;
      }

      if (!isAllowedYtImgHost(sheetUrl)) {
        continue;
      }

      try {
        const imgRes = await fetch(sheetUrl, {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          },
          cache: "no-store",
        });

        if (!imgRes.ok) continue;

        const contentType = imgRes.headers.get("content-type") || "image/jpeg";
        if (!contentType.toLowerCase().startsWith("image/")) continue;

        const arrayBuffer = await imgRes.arrayBuffer();
        if (arrayBuffer.byteLength < 200) continue;

        const base64 = Buffer.from(arrayBuffer).toString("base64");
        return NextResponse.json({
          source: "storyboard",
          spriteDataUrl: `data:${contentType};base64,${base64}`,
          col,
          row,
          cellWidth: cfg.cellWidth,
          cellHeight: cfg.cellHeight,
          timestampSeconds: clampedT,
        });
      } catch {
        // Thử level thấp hơn nếu tải sprite bị lỗi
      }
    }

    return NextResponse.json({ source: "unavailable" }, { status: 200 });
  } catch {
    return NextResponse.json({ source: "unavailable" }, { status: 200 });
  }
}
