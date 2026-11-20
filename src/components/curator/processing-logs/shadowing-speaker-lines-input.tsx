"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Clock,
  Loader2,
  Search,
  User,
  Volume2,
  X,
} from "lucide-react";
import { shadowingApi } from "@/api";
import {
  ShadowingMaterialDto,
  ShadowingRoleDto,
  ShadowingRoleLineDto,
} from "@/types/shadowing";

interface ShadowingSpeakerLinesInputProps {
  materialId: string;
  videoId?: string | null;
  rawInput?: string | null;
  jobLabel?: string | null;
}

function tryParseJson(raw?: string | null): unknown {
  if (!raw || !raw.trim()) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function collectCandidateStrings(
  obj: unknown,
  keys: string[],
  out: Set<string>,
  depth = 0
) {
  if (!obj || typeof obj !== "object" || depth > 5) return;
  if (Array.isArray(obj)) {
    for (const item of obj) {
      collectCandidateStrings(item, keys, out, depth + 1);
    }
    return;
  }
  const rec = obj as Record<string, unknown>;
  for (const [k, v] of Object.entries(rec)) {
    const lk = k.toLowerCase();
    if (typeof v === "string" && v.trim() && keys.includes(lk)) {
      out.add(v.trim().toLowerCase());
    } else if (v && typeof v === "object") {
      collectCandidateStrings(v, keys, out, depth + 1);
    }
  }
}

function extractVideoIdFromInput(rawInput?: string | null): string | null {
  const parsed = tryParseJson(rawInput);
  if (!parsed) return null;
  const found = new Set<string>();
  collectCandidateStrings(parsed, ["videoid", "video_id"], found);
  const first = Array.from(found)[0];
  return first || null;
}

function detectMatchedRoleId(
  roles: ShadowingRoleDto[],
  lines: ShadowingRoleLineDto[],
  rawInput?: string | null,
  jobLabel?: string | null
): string | null {
  if (roles.length === 0) return null;
  if (roles.length === 1) return roles[0].id;

  const parsed = tryParseJson(rawInput);
  const idCandidates = new Set<string>();
  const lineIdCandidates = new Set<string>();
  const nameCandidates = new Set<string>();

  if (parsed) {
    collectCandidateStrings(
      parsed,
      [
        "shadowingroleid",
        "shadowing_role_id",
        "roleid",
        "role_id",
        "speakerid",
        "speaker_id",
      ],
      idCandidates
    );
    collectCandidateStrings(
      parsed,
      [
        "shadowingrolelineid",
        "shadowing_role_line_id",
        "rolelineid",
        "role_line_id",
        "lineid",
        "line_id",
      ],
      lineIdCandidates
    );
    collectCandidateStrings(
      parsed,
      [
        "speakername",
        "speaker_name",
        "rolename",
        "role_name",
        "name",
        "japanesename",
        "japanese_name",
      ],
      nameCandidates
    );
  }

  for (const role of roles) {
    if (
      idCandidates.has(role.id.toLowerCase()) ||
      idCandidates.has(role.speakerId.toLowerCase())
    ) {
      return role.id;
    }
  }

  if (lineIdCandidates.size > 0) {
    const matchedLine = lines.find((l) =>
      lineIdCandidates.has(l.id.toLowerCase())
    );
    if (matchedLine) {
      return matchedLine.shadowingRoleId;
    }
  }

  const labelLower = jobLabel?.toLowerCase() || "";
  const rawLower = rawInput?.toLowerCase() || "";

  for (const role of roles) {
    if (
      rawLower.includes(role.id.toLowerCase()) ||
      rawLower.includes(role.speakerId.toLowerCase())
    ) {
      return role.id;
    }
    const sp = role.speaker;
    const speakerNames = [sp?.name, sp?.japaneseName, sp?.code]
      .filter((s): s is string => Boolean(s && s.trim()))
      .map((s) => s.trim().toLowerCase());

    for (const sName of speakerNames) {
      if (
        nameCandidates.has(sName) ||
        (labelLower && labelLower.includes(sName))
      ) {
        return role.id;
      }
    }
  }

  return null;
}

function getSpeakerDisplayName(role: ShadowingRoleDto, index: number): string {
  const sp = role.speaker;
  if (sp?.name?.trim()) return sp.name.trim();
  if (sp?.japaneseName?.trim()) return sp.japaneseName.trim();
  if (sp?.code?.trim()) return sp.code.trim();
  return `Người nói #${index + 1}`;
}

export function ShadowingSpeakerLinesInput({
  materialId,
  videoId,
  rawInput,
  jobLabel,
}: ShadowingSpeakerLinesInputProps) {
  const [material, setMaterial] = useState<ShadowingMaterialDto | null>(null);
  const [lines, setLines] = useState<ShadowingRoleLineDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeRoleId, setActiveRoleId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const resolvedVideoId = useMemo(
    () => videoId?.trim() || extractVideoIdFromInput(rawInput),
    [videoId, rawInput]
  );

  useEffect(() => {
    if (!materialId || !resolvedVideoId) {
      setMaterial(null);
      setLines([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    let isCancelled = false;
    setIsLoading(true);
    setError(null);

    const loadMaterial = async () => {
      try {
        const firstPageRaw = await shadowingApi.getShadowingMaterialById(
          resolvedVideoId,
          materialId,
          { linePageNumber: 1, linePageSize: 100 }
        );
        if (isCancelled) return;

        const firstMat =
          ((firstPageRaw as unknown as { data?: ShadowingMaterialDto })
            ?.data ?? firstPageRaw) as ShadowingMaterialDto;

        const initialLines = Array.isArray(firstMat?.roleLines?.items)
          ? [...firstMat.roleLines.items]
          : [];

        const totalPages = firstMat?.roleLines?.totalPages ?? 1;
        let allLines = initialLines;

        if (totalPages > 1) {
          const maxPage = Math.min(totalPages, 10);
          const extraPages = await Promise.all(
            Array.from({ length: maxPage - 1 }, (_, i) =>
              shadowingApi.getShadowingMaterialById(
                resolvedVideoId,
                materialId,
                { linePageNumber: i + 2, linePageSize: 100 }
              )
            )
          );
          if (isCancelled) return;

          for (const res of extraPages) {
            const mat =
              ((res as unknown as { data?: ShadowingMaterialDto })?.data ??
                res) as ShadowingMaterialDto;
            if (Array.isArray(mat?.roleLines?.items)) {
              allLines = allLines.concat(mat.roleLines.items);
            }
          }
        }

        const deduped = Array.from(
          new Map(allLines.map((l) => [l.id, l])).values()
        ).sort((a, b) => a.sortOrder - b.sortOrder);

        setMaterial(firstMat);
        setLines(deduped);

        const roles = Array.isArray(firstMat?.roles)
          ? [...firstMat.roles].sort((a, b) => a.sortOrder - b.sortOrder)
          : [];
        const matched = detectMatchedRoleId(
          roles,
          deduped,
          rawInput,
          jobLabel
        );
        setActiveRoleId(matched || roles[0]?.id || "all");
        setSearchQuery("");
      } catch {
        if (!isCancelled) {
          setError(
            "Không tải được dữ liệu thoại từ /api/videos/{videoId}/shadowing-materials/{id}."
          );
          setMaterial(null);
          setLines([]);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    loadMaterial();

    return () => {
      isCancelled = true;
    };
  }, [materialId, resolvedVideoId, rawInput, jobLabel]);

  const sortedRoles = useMemo(() => {
    const roles = Array.isArray(material?.roles) ? material.roles : [];
    return [...roles].sort((a, b) => a.sortOrder - b.sortOrder);
  }, [material]);

  const roleMap = useMemo(() => {
    const map = new Map<string, { role: ShadowingRoleDto; index: number }>();
    sortedRoles.forEach((role, idx) => map.set(role.id, { role, index: idx }));
    return map;
  }, [sortedRoles]);

  const lineCountByRoleId = useMemo(() => {
    const counts = new Map<string, number>();
    for (const line of lines) {
      counts.set(
        line.shadowingRoleId,
        (counts.get(line.shadowingRoleId) || 0) + 1
      );
    }
    return counts;
  }, [lines]);

  const scopedLines = useMemo(() => {
    const byRole =
      activeRoleId === "all"
        ? lines
        : lines.filter((l) => l.shadowingRoleId === activeRoleId);

    const q = searchQuery.trim().toLowerCase();
    if (!q) return byRole;
    return byRole.filter(
      (l) =>
        (l.text && l.text.toLowerCase().includes(q)) ||
        String(l.sortOrder).includes(q)
    );
  }, [lines, activeRoleId, searchQuery]);

  if (!resolvedVideoId) {
    return (
      <div className="rounded-xl border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/60 dark:bg-amber-950/20 px-3 py-2.5 text-[11px] text-amber-700 dark:text-amber-300 flex items-center gap-2">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>
          Chọn Video tương ứng trên thanh lọc để tải danh sách câu thoại của
          người nói trong học liệu này.
        </span>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e] p-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5B8267]" />
        <span>Đang tải câu thoại của người nói...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/20 px-3 py-2.5 text-[11px] text-rose-600 dark:text-rose-300 flex items-center gap-2">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  if (!material) return null;

  return (
    <div className="rounded-xl border border-[#5B8267]/30 dark:border-emerald-500/25 bg-[#5B8267]/[0.04] dark:bg-[#0e161e] p-3 space-y-2.5">
      {/* Material Summary Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <User className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400 shrink-0" />
          <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 truncate">
            {material.name?.trim() || "Học liệu Shadowing"}
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
            v{material.version} · {scopedLines.length} câu thoại
          </span>
        </div>

        {lines.length > 6 && (
          <div className="relative w-full sm:w-44">
            <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm câu thoại..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] pl-6 pr-6 py-1 text-[10px] text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#5B8267]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Speaker Tabs */}
      {sortedRoles.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {sortedRoles.map((role, idx) => {
            const isSelected = activeRoleId === role.id;
            const speakerName = getSpeakerDisplayName(role, idx);
            const count = lineCountByRoleId.get(role.id) ?? 0;
            const color = role.speaker?.themeColor;

            return (
              <button
                key={role.id}
                type="button"
                onClick={() => setActiveRoleId(role.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[#5B8267] text-white border-[#5B8267] shadow-2xs"
                    : "bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/50"
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: isSelected
                      ? "#ffffff"
                      : color || "#5B8267",
                  }}
                />
                <span className="truncate max-w-[140px]">{speakerName}</span>
                <span
                  className={`text-[10px] font-mono px-1 rounded ${
                    isSelected
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

          {sortedRoles.length > 1 && (
            <button
              type="button"
              onClick={() => setActiveRoleId("all")}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                activeRoleId === "all"
                  ? "bg-[#5B8267] text-white border-[#5B8267] shadow-2xs"
                  : "bg-white dark:bg-[#151f28] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <span>Tất cả ({lines.length})</span>
            </button>
          )}
        </div>
      )}

      {/* Lines List */}
      {scopedLines.length === 0 ? (
        <div className="text-[11px] text-slate-400 py-3 text-center">
          Không có câu thoại nào cho người nói này.
        </div>
      ) : (
        <div className="max-h-64 overflow-y-auto space-y-1.5 pr-0.5">
          {scopedLines.map((line) => {
            const roleInfo = roleMap.get(line.shadowingRoleId);
            const speakerLabel = roleInfo
              ? getSpeakerDisplayName(roleInfo.role, roleInfo.index)
              : null;

            return (
              <div
                key={line.id}
                className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151f28] px-2.5 py-2 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 shrink-0">
                      #{line.sortOrder}
                    </span>
                    {activeRoleId === "all" && speakerLabel && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 truncate max-w-[120px]">
                        {speakerLabel}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400">
                      <Clock className="w-2.5 h-2.5" />
                      {line.startTime} → {line.endTime}
                    </span>
                  </div>

                  {line.audioUrl && (
                    <a
                      href={line.audioUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#5B8267] dark:text-emerald-400 hover:underline shrink-0"
                      title="Mở file âm thanh của câu thoại"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>Audio</span>
                    </a>
                  )}
                </div>

                <p className="text-xs text-slate-800 dark:text-slate-100 leading-relaxed break-words">
                  {line.text || "(Không có nội dung văn bản)"}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
