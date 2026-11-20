"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Clock,
  Headphones,
  Loader2,
  Mic,
  Volume2,
} from "lucide-react";
import { shadowingApi } from "@/api";
import { AttemptDetailDto } from "@/types/shadowing-attempt";
import {
  ShadowingMaterialDto,
  ShadowingRoleDto,
  ShadowingRoleLineDto,
} from "@/types/shadowing";

interface AssessmentAudioComparisonProps {
  rawInput?: string | null;
  attemptDetail?: AttemptDetailDto | null;
  videoId?: string | null;
  materialId?: string | null;
}

const materialCache = new Map<string, ShadowingMaterialDto>();

function tryParseJson(raw?: string | null): Record<string, unknown> | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

function getStringField(
  obj: Record<string, unknown> | null,
  candidates: string[]
): string | null {
  if (!obj) return null;
  for (const [key, value] of Object.entries(obj)) {
    if (
      typeof value === "string" &&
      value.trim() &&
      candidates.includes(key.toLowerCase())
    ) {
      return value.trim();
    }
  }
  return null;
}

function getSpeakerName(
  roles: ShadowingRoleDto[] | null | undefined,
  shadowingRoleId?: string
): string | null {
  if (!roles || !shadowingRoleId) return null;
  const role = roles.find((r) => r.id === shadowingRoleId);
  const sp = role?.speaker;
  return sp?.name?.trim() || sp?.japaneseName?.trim() || sp?.code?.trim() || null;
}

export function AssessmentAudioComparison({
  rawInput,
  attemptDetail,
  videoId,
  materialId,
}: AssessmentAudioComparisonProps) {
  const [material, setMaterial] = useState<ShadowingMaterialDto | null>(null);
  const [lines, setLines] = useState<ShadowingRoleLineDto[]>([]);
  const [isLoadingRef, setIsLoadingRef] = useState<boolean>(false);
  const [refError, setRefError] = useState<string | null>(null);

  const parsedInput = useMemo(() => tryParseJson(rawInput), [rawInput]);

  const inputRefKey = useMemo(
    () =>
      getStringField(parsedInput, [
        "referenceaudiokey",
        "reference_audio_key",
        "originalaudiokey",
        "original_audio_key",
      ]),
    [parsedInput]
  );

  const inputUserKey = useMemo(
    () =>
      getStringField(parsedInput, [
        "useraudiokey",
        "user_audio_key",
        "learneraudiokey",
        "learner_audio_key",
        "audiokey",
        "audio_key",
      ]) || attemptDetail?.audioKey || null,
    [parsedInput, attemptDetail?.audioKey]
  );

  const inputRefUrl = useMemo(
    () =>
      getStringField(parsedInput, [
        "referenceaudiourl",
        "reference_audio_url",
        "originalaudiourl",
        "original_audio_url",
      ]),
    [parsedInput]
  );

  const inputUserUrl = useMemo(
    () =>
      getStringField(parsedInput, [
        "useraudiourl",
        "user_audio_url",
        "learneraudiourl",
        "learner_audio_url",
        "audiourl",
        "audio_url",
      ]),
    [parsedInput]
  );

  useEffect(() => {
    if (!videoId || !materialId) {
      setMaterial(null);
      setLines([]);
      setIsLoadingRef(false);
      setRefError(null);
      return;
    }

    const cacheKey = `${videoId}:${materialId}`;
    const cached = materialCache.get(cacheKey);
    if (cached) {
      setMaterial(cached);
      setLines(
        Array.isArray(cached.roleLines?.items) ? cached.roleLines.items : []
      );
      setIsLoadingRef(false);
      setRefError(null);
      return;
    }

    let isCancelled = false;
    setIsLoadingRef(true);
    setRefError(null);

    const loadMaterialLines = async () => {
      try {
        const firstRaw = await shadowingApi.getShadowingMaterialById(
          videoId,
          materialId,
          { linePageNumber: 1, linePageSize: 100 }
        );
        if (isCancelled) return;

        const firstMat =
          ((firstRaw as unknown as { data?: ShadowingMaterialDto })?.data ??
            firstRaw) as ShadowingMaterialDto;

        let allLines = Array.isArray(firstMat?.roleLines?.items)
          ? [...firstMat.roleLines.items]
          : [];

        const totalPages = firstMat?.roleLines?.totalPages ?? 1;
        if (totalPages > 1) {
          const maxPage = Math.min(totalPages, 10);
          const extra = await Promise.all(
            Array.from({ length: maxPage - 1 }, (_, i) =>
              shadowingApi.getShadowingMaterialById(videoId, materialId, {
                linePageNumber: i + 2,
                linePageSize: 100,
              })
            )
          );
          if (isCancelled) return;
          for (const res of extra) {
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
        );

        const normalizedMat: ShadowingMaterialDto = {
          ...firstMat,
          roleLines: {
            pageNumber: 1,
            totalPages: 1,
            totalCount: deduped.length,
            hasPreviousPage: false,
            hasNextPage: false,
            items: deduped,
          },
        };
        materialCache.set(cacheKey, normalizedMat);
        setMaterial(normalizedMat);
        setLines(deduped);
      } catch {
        if (!isCancelled) {
          setRefError("Không tải được Audio gốc từ học liệu.");
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingRef(false);
        }
      }
    };

    loadMaterialLines();

    return () => {
      isCancelled = true;
    };
  }, [videoId, materialId]);

  const matchedRoleLine = useMemo(() => {
    if (!lines.length) return null;
    if (attemptDetail?.roleLineId) {
      const byId = lines.find((l) => l.id === attemptDetail.roleLineId);
      if (byId) return byId;
    }
    if (inputRefKey) {
      const byKey = lines.find((l) => l.audioKey === inputRefKey);
      if (byKey) return byKey;
    }
    return null;
  }, [lines, attemptDetail?.roleLineId, inputRefKey]);

  const referenceAudioUrl = matchedRoleLine?.audioUrl || inputRefUrl || null;
  const learnerAudioUrl = attemptDetail?.audioUrl || inputUserUrl || null;
  const speakerName = getSpeakerName(
    material?.roles,
    matchedRoleLine?.shadowingRoleId
  );

  return (
    <div className="rounded-xl border border-[#5B8267]/30 dark:border-emerald-500/25 bg-[#5B8267]/[0.04] dark:bg-[#0e161e] p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-100">
          <Headphones className="w-3.5 h-3.5 text-[#5B8267] dark:text-emerald-400" />
          <span>So sánh Audio gốc & Audio Learner</span>
        </div>
        {speakerName && (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-300">
            {speakerName}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {/* Original / Reference Audio */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#5B8267] dark:text-emerald-400">
              <Volume2 className="w-3.5 h-3.5" />
              <span>Audio gốc</span>
            </span>
            {matchedRoleLine && (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400">
                <Clock className="w-2.5 h-2.5" />
                #{matchedRoleLine.sortOrder} · {matchedRoleLine.startTime}
              </span>
            )}
          </div>

          {isLoadingRef ? (
            <div className="h-9 flex items-center gap-2 text-[11px] text-slate-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5B8267]" />
              <span>Đang tải audio gốc...</span>
            </div>
          ) : referenceAudioUrl ? (
            <audio
              controls
              preload="none"
              src={referenceAudioUrl}
              className="w-full h-9"
            />
          ) : (
            <div className="rounded-md bg-slate-50 dark:bg-[#0e161e] px-2.5 py-2 text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p>{refError || "Chưa có URL Audio gốc."}</p>
                {inputRefKey && (
                  <p className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
                    {inputRefKey}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Learner Audio */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-sky-600 dark:text-sky-400">
              <Mic className="w-3.5 h-3.5" />
              <span>Audio Learner</span>
            </span>
            {attemptDetail?.durationMs != null && (
              <span className="text-[10px] font-mono text-slate-400">
                {(attemptDetail.durationMs / 1000).toFixed(1)}s
              </span>
            )}
          </div>

          {learnerAudioUrl ? (
            <audio
              controls
              preload="none"
              src={learnerAudioUrl}
              className="w-full h-9"
            />
          ) : (
            <div className="rounded-md bg-slate-50 dark:bg-[#0e161e] px-2.5 py-2 text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p>Chưa có URL Audio Learner.</p>
                {inputUserKey && (
                  <p className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
                    {inputUserKey}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
