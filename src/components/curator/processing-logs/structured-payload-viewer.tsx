"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Search, X } from "lucide-react";

const INITIAL_ARRAY_LIMIT = 25;
const ARRAY_STEP = 30;

function tryParseJson(raw?: string | null): {
  isJson: boolean;
  value: unknown;
} {
  if (!raw || !raw.trim()) return { isJson: false, value: null };
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
    (trimmed.startsWith("[") && trimmed.endsWith("]"))
  ) {
    try {
      return { isJson: true, value: JSON.parse(trimmed) };
    } catch {
      return { isJson: false, value: null };
    }
  }
  return { isJson: false, value: null };
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

function unwrapStructuredValue(val: unknown): unknown {
  if (typeof val === "string") {
    const parsed = tryParseJson(val);
    if (parsed.isJson) return parsed.value;
  }
  return val;
}

function isPrimitive(val: unknown): boolean {
  const unwrapped = unwrapStructuredValue(val);
  return (
    unwrapped === null ||
    unwrapped === undefined ||
    typeof unwrapped === "string" ||
    typeof unwrapped === "number" ||
    typeof unwrapped === "boolean"
  );
}

function formatPrimitiveValue(val: unknown): string {
  if (val === null || val === undefined) return "—";
  if (typeof val === "boolean") return val ? "true" : "false";
  return String(val);
}

function isNlpTokenLike(val: unknown): boolean {
  if (!isPlainObject(val)) return false;
  return (
    "lemma" in val ||
    "tag" in val ||
    "dep" in val ||
    "start_token" in val ||
    "bunsetsu" in val
  );
}

function getItemHeadline(item: Record<string, unknown>): {
  seq?: string;
  timeRange?: string;
  primaryText?: string;
  badgeText?: string;
  badgeTone?: "success" | "warn" | "danger" | "neutral";
  usedKeys: Set<string>;
} {
  const usedKeys = new Set<string>();
  let seq: string | undefined;
  if (item.sequence !== undefined && item.sequence !== null) {
    seq = `#${item.sequence}`;
    usedKeys.add("sequence");
  } else if (item.idx !== undefined && item.idx !== null) {
    seq = `#${item.idx}`;
    usedKeys.add("idx");
  }

  let timeRange: string | undefined;
  const start = item.start_time ?? item.startTime;
  const end = item.end_time ?? item.endTime;
  if (typeof start === "string" || typeof end === "string") {
    timeRange = `${start ?? "?"} → ${end ?? "?"}`;
    usedKeys.add("start_time");
    usedKeys.add("end_time");
    usedKeys.add("startTime");
    usedKeys.add("endTime");
  }

  const textCandidates = [
    "text",
    "translatedText",
    "translation",
    "japaneseText",
    "Word",
    "word",
    "Syllable",
    "syllable",
    "Phoneme",
    "phoneme",
    "Display",
    "Lexical",
    "title",
    "message",
    "error",
    "label",
    "name",
    "Name",
    "Type",
  ];
  let primaryText: string | undefined;
  for (const key of textCandidates) {
    if (typeof item[key] === "string" && (item[key] as string).trim()) {
      primaryText = item[key] as string;
      usedKeys.add(key);
      break;
    }
  }

  let badgeText: string | undefined;
  let badgeTone: "success" | "warn" | "danger" | "neutral" | undefined;
  const scoreVal = item.AccuracyScore ?? item.accuracyScore ?? item.PronScore;
  const errorType = item.ErrorType ?? item.errorType;

  if (typeof scoreVal === "number") {
    badgeText = `Accuracy: ${scoreVal}`;
    badgeTone =
      scoreVal >= 80 ? "success" : scoreVal >= 50 ? "warn" : "danger";
    usedKeys.add("AccuracyScore");
    usedKeys.add("accuracyScore");
    usedKeys.add("PronScore");
  }

  if (typeof errorType === "string" && errorType.trim()) {
    badgeText = badgeText ? `${badgeText} · ${errorType}` : errorType;
    if (errorType !== "None" && (!badgeTone || badgeTone === "success")) {
      badgeTone = "warn";
    }
    usedKeys.add("ErrorType");
    usedKeys.add("errorType");
  }

  return { seq, timeRange, primaryText, badgeText, badgeTone, usedKeys };
}

function NestedTokensOrArray({
  label,
  items,
}: {
  label: string;
  items: unknown[];
}) {
  const [expanded, setExpanded] = useState(false);

  const isNlpArray = useMemo(
    () => items.length > 0 && items.every((it) => isNlpTokenLike(it)),
    [items]
  );

  return (
    <div className="pt-1">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#5B8267] dark:text-emerald-400 hover:underline cursor-pointer"
      >
        {expanded ? (
          <ChevronDown className="w-3 h-3" />
        ) : (
          <ChevronRight className="w-3 h-3" />
        )}
        <span>
          {label} ({items.length})
        </span>
      </button>

      {expanded &&
        (isNlpArray ? (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {items.slice(0, 120).map((sub, i) => {
              if (isPlainObject(sub)) {
                const subText =
                  (typeof sub.text === "string" && sub.text) ||
                  (typeof sub.lemma === "string" && sub.lemma) ||
                  (typeof sub.name === "string" && sub.name) ||
                  `#${i + 1}`;
                const meta =
                  (typeof sub.tag === "string" && sub.tag.split("-")[0]) ||
                  (typeof sub.dep === "string" && sub.dep) ||
                  (typeof sub.reading === "string" && sub.reading) ||
                  "";
                return (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-[10px] text-slate-700 dark:text-slate-200"
                  >
                    <span className="font-semibold">{subText}</span>
                    {meta && (
                      <span className="text-[9px] font-mono text-slate-400">
                        {meta}
                      </span>
                    )}
                  </span>
                );
              }
              return (
                <span
                  key={i}
                  className="px-1.5 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-[10px] font-mono text-slate-700 dark:text-slate-200"
                >
                  {formatPrimitiveValue(sub)}
                </span>
              );
            })}
            {items.length > 120 && (
              <span className="text-[10px] text-slate-400 self-center">
                ... +{items.length - 120} mục (xem đầy đủ ở Raw JSON)
              </span>
            )}
          </div>
        ) : (
          <div className="mt-1.5 pl-2.5 border-l-2 border-[#5B8267]/25 dark:border-emerald-500/25">
            <DataArraySection items={items} />
          </div>
        ))}
    </div>
  );
}

function NestedObjectCollapsible({
  label,
  data,
}: {
  label: string;
  data: Record<string, unknown>;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="pt-1">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#5B8267] dark:text-emerald-400 hover:underline cursor-pointer"
      >
        {expanded ? (
          <ChevronDown className="w-3 h-3" />
        ) : (
          <ChevronRight className="w-3 h-3" />
        )}
        <span>{label}</span>
      </button>

      {expanded && (
        <div className="mt-1.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e] p-2">
          <ObjectDataView data={data} />
        </div>
      )}
    </div>
  );
}

function DataArraySection({
  label,
  items,
}: {
  label?: string;
  items: unknown[];
}) {
  const [visibleLimit, setVisibleLimit] = useState(INITIAL_ARRAY_LIMIT);
  const [filterQuery, setFilterQuery] = useState("");

  useEffect(() => {
    setVisibleLimit(INITIAL_ARRAY_LIMIT);
    setFilterQuery("");
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      if (isPrimitive(item)) {
        return String(item ?? "").toLowerCase().includes(q);
      }
      try {
        return JSON.stringify(item).toLowerCase().includes(q);
      } catch {
        return false;
      }
    });
  }, [items, filterQuery]);

  const displayedItems = useMemo(
    () => filteredItems.slice(0, visibleLimit),
    [filteredItems, visibleLimit]
  );

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {label && (
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
              {label}
            </span>
          )}
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {filteredItems.length} mục
          </span>
        </div>

        {items.length > 8 && (
          <div className="relative w-44">
            <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Lọc trong danh sách..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] pl-6 pr-6 py-1 text-[10px] text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
            />
            {filterQuery && (
              <button
                type="button"
                onClick={() => setFilterQuery("")}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {displayedItems.length === 0 ? (
        <div className="text-[11px] text-slate-400 py-3 text-center">
          Không có mục nào phù hợp.
        </div>
      ) : (
        <div className="space-y-1.5">
          {displayedItems.map((rawItem, idx) => {
            const item = unwrapStructuredValue(rawItem);

            if (Array.isArray(item)) {
              return (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151f28] p-2.5"
                >
                  <DataArraySection label={`#${idx + 1}`} items={item} />
                </div>
              );
            }

            if (!isPlainObject(item)) {
              return (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151f28] px-2.5 py-1.5 text-[11px] font-mono text-slate-700 dark:text-slate-200 flex items-start gap-2"
                >
                  <span className="text-slate-400 shrink-0">#{idx + 1}</span>
                  <span className="break-words">
                    {formatPrimitiveValue(item)}
                  </span>
                </div>
              );
            }

            const {
              seq,
              timeRange,
              primaryText,
              badgeText,
              badgeTone,
              usedKeys,
            } = getItemHeadline(item);
            const entries = Object.entries(item)
              .filter(([k]) => !usedKeys.has(k))
              .map(([k, v]) => [k, unwrapStructuredValue(v)] as const);
            const primitiveEntries = entries.filter(([, v]) => isPrimitive(v));
            const complexEntries = entries.filter(([, v]) => !isPrimitive(v));

            const badgeClass =
              badgeTone === "success"
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                : badgeTone === "warn"
                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : badgeTone === "danger"
                    ? "bg-rose-500/15 text-rose-700 dark:text-rose-400"
                    : "bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300";

            return (
              <div
                key={idx}
                className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151f28] p-2.5 space-y-1.5"
              >
                {(seq || timeRange || primaryText || badgeText) && (
                  <div className="space-y-1">
                    {(seq || timeRange || badgeText) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                        <div className="flex flex-wrap items-center gap-2">
                          {seq && (
                            <span className="px-1.5 py-0.2 rounded bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 font-bold">
                              {seq}
                            </span>
                          )}
                          {timeRange && (
                            <span className="text-slate-400">{timeRange}</span>
                          )}
                        </div>
                        {badgeText && (
                          <span
                            className={`px-1.5 py-0.5 rounded font-semibold ${badgeClass}`}
                          >
                            {badgeText}
                          </span>
                        )}
                      </div>
                    )}
                    {primaryText && (
                      <p className="text-xs font-medium text-slate-900 dark:text-white leading-relaxed break-words">
                        {primaryText}
                      </p>
                    )}
                  </div>
                )}

                {primitiveEntries.length > 0 && (
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px]">
                    {primitiveEntries.map(([k, v]) => (
                      <div
                        key={k}
                        className="inline-flex items-baseline gap-1 min-w-0 max-w-full"
                      >
                        <span className="text-slate-400 shrink-0">{k}:</span>
                        <span
                          className="font-mono text-slate-700 dark:text-slate-300 truncate max-w-[240px]"
                          title={formatPrimitiveValue(v)}
                        >
                          {formatPrimitiveValue(v)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {complexEntries.map(([k, v]) => {
                  if (Array.isArray(v)) {
                    return (
                      <NestedTokensOrArray key={k} label={k} items={v} />
                    );
                  }
                  if (isPlainObject(v)) {
                    return (
                      <NestedObjectCollapsible key={k} label={k} data={v} />
                    );
                  }
                  return null;
                })}
              </div>
            );
          })}
        </div>
      )}

      {filteredItems.length > visibleLimit && (
        <div className="flex items-center justify-between gap-2 pt-1 text-[10px]">
          <span className="text-slate-400">
            Đang xem {displayedItems.length} / {filteredItems.length} mục
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setVisibleLimit((prev) => prev + ARRAY_STEP)}
              className="font-semibold text-[#5B8267] hover:underline cursor-pointer"
            >
              Xem thêm (+{ARRAY_STEP})
            </button>
            <button
              type="button"
              onClick={() => setVisibleLimit(filteredItems.length)}
              className="font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:underline cursor-pointer"
            >
              Hiện tất cả
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ObjectDataView({ data }: { data: Record<string, unknown> }) {
  const entries = Object.entries(data).map(
    ([k, v]) => [k, unwrapStructuredValue(v)] as const
  );
  const primitiveEntries = entries.filter(([, v]) => isPrimitive(v));
  const complexEntries = entries.filter(([, v]) => !isPrimitive(v));

  return (
    <div className="space-y-2.5">
      {primitiveEntries.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {primitiveEntries.map(([key, value]) => (
            <div
              key={key}
              className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151f28] px-2.5 py-1.5 min-w-0"
            >
              <span className="block text-[10px] font-semibold text-slate-400 truncate">
                {key}
              </span>
              <span
                className="block text-[11px] font-mono text-slate-800 dark:text-slate-100 break-words mt-0.5"
                title={formatPrimitiveValue(value)}
              >
                {formatPrimitiveValue(value)}
              </span>
            </div>
          ))}
        </div>
      )}

      {complexEntries.map(([key, value]) => {
        if (Array.isArray(value)) {
          return <DataArraySection key={key} label={key} items={value} />;
        }
        if (isPlainObject(value)) {
          return (
            <div
              key={key}
              className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-100/50 dark:bg-[#0b1118]/70 p-2.5 space-y-2"
            >
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block">
                {key}
              </span>
              <ObjectDataView data={value} />
            </div>
          );
        }
        return null;
      })}
    </div>
  );
}

function TextSegmentsSection({
  raw,
  segmentStartIndex = 1,
}: {
  raw: string;
  segmentStartIndex?: number;
}) {
  const [visibleLimit, setVisibleLimit] = useState(INITIAL_ARRAY_LIMIT);
  const [filterQuery, setFilterQuery] = useState("");

  const segments = useMemo(() => {
    const lines = raw
      .replace(/\r?\n$/, "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    return lines.map((text, idx) => ({
      seq: segmentStartIndex + idx,
      text,
    }));
  }, [raw, segmentStartIndex]);

  useEffect(() => {
    setVisibleLimit(INITIAL_ARRAY_LIMIT);
    setFilterQuery("");
  }, [raw, segmentStartIndex]);

  const filteredSegments = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return segments;
    return segments.filter(
      (s) =>
        s.text.toLowerCase().includes(q) || String(s.seq).includes(q)
    );
  }, [segments, filterQuery]);

  const displayedSegments = useMemo(
    () => filteredSegments.slice(0, visibleLimit),
    [filteredSegments, visibleLimit]
  );

  if (segments.length <= 1) {
    const single = segments[0]?.text ?? raw.trim();
    const isUrl = /^https?:\/\/\S+$/i.test(single);
    return (
      <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151f28] px-3 py-2">
        <span className="block text-[10px] font-semibold text-slate-400 mb-0.5">
          {isUrl ? "Đường dẫn" : "Nội dung"}
        </span>
        {isUrl ? (
          <a
            href={single}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-mono text-[#5B8267] dark:text-emerald-400 hover:underline break-all"
          >
            {single}
          </a>
        ) : (
          <p className="text-xs text-slate-800 dark:text-slate-100 leading-relaxed break-words">
            {single}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
            Danh sách hội thoại
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {filteredSegments.length} hội thoại
          </span>
        </div>

        {segments.length > 8 && (
          <div className="relative w-44">
            <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Tìm hội thoại..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] pl-6 pr-6 py-1 text-[10px] text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
            />
            {filterQuery && (
              <button
                type="button"
                onClick={() => setFilterQuery("")}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {displayedSegments.length === 0 ? (
        <div className="text-[11px] text-slate-400 py-3 text-center">
          Không có hội thoại nào phù hợp.
        </div>
      ) : (
        <div className="space-y-1.5">
          {displayedSegments.map((seg) => (
            <div
              key={seg.seq}
              className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151f28] px-2.5 py-2 flex items-start gap-2.5"
            >
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 shrink-0 mt-0.5">
                #{seg.seq}
              </span>
              <p className="text-xs text-slate-800 dark:text-slate-100 leading-relaxed break-words min-w-0 flex-1">
                {seg.text}
              </p>
            </div>
          ))}
        </div>
      )}

      {filteredSegments.length > visibleLimit && (
        <div className="flex items-center justify-between gap-2 pt-1 text-[10px]">
          <span className="text-slate-400">
            Đang xem {displayedSegments.length} / {filteredSegments.length} hội thoại
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setVisibleLimit((prev) => prev + ARRAY_STEP)}
              className="font-semibold text-[#5B8267] hover:underline cursor-pointer"
            >
              Xem thêm (+{ARRAY_STEP})
            </button>
            <button
              type="button"
              onClick={() => setVisibleLimit(filteredSegments.length)}
              className="font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:underline cursor-pointer"
            >
              Hiện tất cả
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface StructuredPayloadViewerProps {
  raw?: string | null;
  emptyLabel: string;
  isFailed?: boolean;
  segmentStartIndex?: number;
}

export function StructuredPayloadViewer({
  raw,
  emptyLabel,
  isFailed = false,
  segmentStartIndex = 1,
}: StructuredPayloadViewerProps) {
  const { isJson, value } = useMemo(() => tryParseJson(raw), [raw]);

  if (!raw || !raw.trim()) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0e161e] p-3 text-[11px] font-mono text-slate-400">
        {emptyLabel}
      </div>
    );
  }

  const containerClass = `rounded-xl border p-3 overflow-auto max-h-64 ${
    isFailed
      ? "border-rose-300/70 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200"
      : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0e161e] text-slate-700 dark:text-slate-200"
  }`;

  if (!isJson) {
    return (
      <div className={containerClass}>
        <TextSegmentsSection
          raw={raw}
          segmentStartIndex={segmentStartIndex}
        />
      </div>
    );
  }

  return (
    <div className={containerClass}>
      {Array.isArray(value) ? (
        <DataArraySection items={value} />
      ) : isPlainObject(value) ? (
        <ObjectDataView data={value} />
      ) : (
        <span className="text-xs font-mono break-words">
          {formatPrimitiveValue(value)}
        </span>
      )}
    </div>
  );
}
