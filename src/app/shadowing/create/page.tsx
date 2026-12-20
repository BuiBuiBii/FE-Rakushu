"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Home, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";
import {
  videoApi,
  speakerApi,
  shadowingApi,
  shadowingSessionApi,
  shadowingInvitationApi,
  profileApi,
} from "@/api";
import { LearnerVideoItem } from "@/types/video-api";
import { SpeakerDto } from "@/types/speaker";
import { ShadowingMaterialDto } from "@/types/shadowing";
import { LearnerProfileResponse } from "@/types/profile";
import { SubtitleItem } from "@/types/watch";
import { LearnerTranscriptLine } from "@/types/learner-transcript";
import {
  fetchLearnerTranscript,
  mapLearnerTranscriptToSubtitleItems,
} from "@/services/learner-transcript-service";
import {
  Step1VideoSelector,
  Step2MaterialCreator,
  Step3SessionCreator,
  ExistingMaterialsCard,
  resolveVideoThumbnail,
} from "@/components/shadowing/create";
import { getApiErrorMessage } from "@/lib/api-error";
import { saveCreatedInvitations } from "@/lib/shadowing-invitations";

export default function CreateShadowingSessionPage() {
  const router = useRouter();

  // Current User
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // Step 1: Selected Video & Data
  const [selectedVideo, setSelectedVideo] = useState<LearnerVideoItem | null>(
    null
  );
  const [segments, setSegments] = useState<SubtitleItem[]>([]);
  const [speakers, setSpeakers] = useState<SpeakerDto[]>([]);
  const [isLoadingSegments, setIsLoadingSegments] = useState(false);

  // Step 2: Materials of Selected Video
  const [materials, setMaterials] = useState<ShadowingMaterialDto[]>([]);
  const [selectedMaterial, setSelectedMaterial] =
    useState<ShadowingMaterialDto | null>(null);
  const [editingMaterial, setEditingMaterial] =
    useState<ShadowingMaterialDto | null>(null);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(false);
  const [materialIdsWithSessions, setMaterialIdsWithSessions] = useState<
    Set<string>
  >(() => new Set());

  // Step 3: Creating Session
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [createSessionError, setCreateSessionError] = useState<string | null>(null);

  // Fetch Current User
  useEffect(() => {
    profileApi
      .getProfile<LearnerProfileResponse>()
      .then((res) => {
        if (res?.id) setCurrentUserId(res.id);
      })
      .catch(() => { });
  }, []);

  // Fetch material IDs that already have at least one created session
  const fetchSessionMaterialIds = useCallback(async () => {
    try {
      const collectedIds = new Set<string>();
      const addSessions = (items?: { material?: { id?: string | null } | null }[] | null) => {
        (items || []).forEach((sess) => {
          const matId = sess?.material?.id || (sess as { materialId?: string })?.materialId;
          if (matId) collectedIds.add(String(matId).toLowerCase());
        });
      };

      const [firstMyRes, allPublicRes] = await Promise.all([
        shadowingSessionApi
          .getMyShadowingSessions({ pageNumber: 1, pageSize: 100 })
          .catch(() => null),
        shadowingSessionApi
          .getAllShadowingSessions({ pageNumber: 1, pageSize: 100 })
          .catch(() => null),
      ]);

      addSessions(firstMyRes?.items);
      addSessions(allPublicRes?.items);

      let page = 2;
      let hasNext = Boolean(firstMyRes?.hasNextPage);
      while (hasNext && page <= 5) {
        const nextRes = await shadowingSessionApi
          .getMyShadowingSessions({ pageNumber: page, pageSize: 100 })
          .catch(() => null);
        if (!nextRes) break;
        addSessions(nextRes.items);
        hasNext = Boolean(nextRes.hasNextPage);
        page++;
      }

      setMaterialIdsWithSessions(collectedIds);
    } catch {
      // Bỏ qua nếu không tải được danh sách phòng
    }
  }, []);

  useEffect(() => {
    void fetchSessionMaterialIds();
  }, [fetchSessionMaterialIds]);

  // Fetch Materials for Selected Video
  const isPollingMaterialsRef = useRef(false);

  const fetchMaterials = useCallback(
    async (videoId: string, options?: { silent?: boolean }) => {
      const silent = options?.silent ?? false;
      if (silent && isPollingMaterialsRef.current) return;

      try {
        if (silent) {
          isPollingMaterialsRef.current = true;
        } else {
          setIsLoadingMaterials(true);
        }
        const res = await shadowingApi.getShadowingMaterials(videoId, {
          pageSize: 50,
          linePageSize: 1,
        });
        const items = res.items || [];
        setMaterials(items);
        if (!silent) {
          void fetchSessionMaterialIds();
        }
      } catch {
        if (!silent) {
          setMaterials([]);
        }
      } finally {
        if (silent) {
          isPollingMaterialsRef.current = false;
        } else {
          setIsLoadingMaterials(false);
        }
      }
    },
    [fetchSessionMaterialIds]
  );

  // Auto-polling danh sách trích đoạn của video đang chọn mỗi 3 giây
  useEffect(() => {
    const videoId = selectedVideo?.id;
    if (!videoId) return;

    const intervalId = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      void fetchMaterials(videoId, { silent: true });
    }, 3000);

    return () => clearInterval(intervalId);
  }, [selectedVideo?.id, fetchMaterials]);

  // Handle Video Selection
  const handleSelectVideo = async (video: LearnerVideoItem | null) => {
    setSelectedVideo(video);
    setSelectedMaterial(null);
    setEditingMaterial(null);
    setSegments([]);
    setSpeakers([]);
    setMaterials([]);

    if (!video) return;

    try {
      setIsLoadingSegments(true);

      // Fetch all transcript learning pages using the same service as /watch
      const fetchAllSegments = async (): Promise<LearnerTranscriptLine[]> => {
        let page = 1;
        let all: LearnerTranscriptLine[] = [];
        while (page <= 20) {
          const res = await fetchLearnerTranscript(video.id, {
            pageNumber: page,
            pageSize: 100,
          });
          const items = res?.items || [];
          all = all.concat(items);
          if (!res?.hasNextPage || items.length === 0) break;
          page++;
        }
        return all;
      };

      const [
        detailRes,
        segLinesRes,
        videoSpeakersRes,
        allSpeakersRes,
      ] = await Promise.all([
        videoApi.getVideoById(video.id).catch(() => null),
        fetchAllSegments().catch(() => []),
        speakerApi.getVideoSpeakers(video.id).catch(() => []),
        speakerApi.getSpeakers({ pageSize: 100 }).catch(() => ({ items: [] })),
      ]);

      if (detailRes) {
        setSelectedVideo((prev) =>
          prev?.id === detailRes.id ? { ...prev, ...detailRes } : prev
        );
      }

      // Build speaker enrichment maps (matching /watch/[videoId]/page.tsx)
      const speakerNameMap = new Map<string, string>();
      const speakerAvatarMap = new Map<string, string>();
      const speakerColorMap = new Map<string, string>();
      const speakerIdMap = new Map<string, string>();

      const registerSpeaker = (
        key: string | null | undefined,
        spk?: Partial<SpeakerDto> | null
      ) => {
        if (!key || !spk) return;
        if (spk.id && !speakerIdMap.has(key)) speakerIdMap.set(key, spk.id);
        if (spk.name && !speakerNameMap.has(key))
          speakerNameMap.set(key, spk.name);
        if (spk.avatarUrl && !speakerAvatarMap.has(key))
          speakerAvatarMap.set(key, spk.avatarUrl);
        if (spk.themeColor && !speakerColorMap.has(key))
          speakerColorMap.set(key, spk.themeColor);
      };

      const videoSpeakers = Array.isArray(videoSpeakersRes)
        ? videoSpeakersRes
        : [];
      videoSpeakers.forEach((spk) => {
        registerSpeaker(spk.id, spk);
        registerSpeaker(spk.name, spk);
      });

      const systemSpeakers = Array.isArray(allSpeakersRes?.items)
        ? allSpeakersRes.items
        : [];
      systemSpeakers.forEach((spk) => {
        registerSpeaker(spk.id, spk);
        registerSpeaker(spk.name, spk);
      });

      const enrichedSpeakers: SpeakerDto[] = videoSpeakers.map((spk) => ({
        ...spk,
        avatarUrl:
          spk.avatarUrl ||
          (spk.id ? speakerAvatarMap.get(spk.id) : undefined) ||
          (spk.name ? speakerAvatarMap.get(spk.name) : undefined) ||
          null,
        themeColor:
          spk.themeColor ||
          (spk.id ? speakerColorMap.get(spk.id) : undefined) ||
          (spk.name ? speakerColorMap.get(spk.name) : undefined) ||
          "#5B8267",
      }));

      const sortedLines = [...segLinesRes].sort(
        (a, b) => (a.sequence || 0) - (b.sequence || 0)
      );
      const mappedSubtitles = mapLearnerTranscriptToSubtitleItems(sortedLines);
      const enrichedSubtitles: SubtitleItem[] = mappedSubtitles.map((sub) => {
        if (!sub.speaker) return sub;

        const currentName = sub.speaker.name;
        const isCurrentUnassigned =
          !currentName ||
          currentName === "Chưa gán vai" ||
          currentName.toLowerCase().startsWith("spk_");

        const matchedName =
          (!isCurrentUnassigned ? currentName : undefined) ||
          (sub.speaker.id ? speakerNameMap.get(sub.speaker.id) : undefined) ||
          (sub.speaker.speakerLabel
            ? speakerNameMap.get(sub.speaker.speakerLabel)
            : undefined);

        const finalName = matchedName || currentName;

        const matchedId =
          (sub.speaker.id ? speakerIdMap.get(sub.speaker.id) : undefined) ||
          (sub.speaker.speakerLabel
            ? speakerIdMap.get(sub.speaker.speakerLabel)
            : undefined) ||
          (finalName ? speakerIdMap.get(finalName) : undefined) ||
          sub.speaker.id;

        const matchedAvatar =
          sub.speaker.avatarUrl ||
          (sub.speaker.id ? speakerAvatarMap.get(sub.speaker.id) : undefined) ||
          (sub.speaker.speakerLabel
            ? speakerAvatarMap.get(sub.speaker.speakerLabel)
            : undefined) ||
          (finalName ? speakerAvatarMap.get(finalName) : undefined);

        const matchedColor =
          sub.speaker.themeColor ||
          (sub.speaker.id ? speakerColorMap.get(sub.speaker.id) : undefined) ||
          (sub.speaker.speakerLabel
            ? speakerColorMap.get(sub.speaker.speakerLabel)
            : undefined) ||
          (finalName ? speakerColorMap.get(finalName) : undefined);

        return {
          ...sub,
          speaker: {
            ...sub.speaker,
            id: matchedId || null,
            name: finalName,
            avatarUrl: matchedAvatar || sub.speaker.avatarUrl,
            themeColor: matchedColor || sub.speaker.themeColor,
          },
        };
      });

      setSegments(enrichedSubtitles);
      setSpeakers(enrichedSpeakers);

      // Load materials
      await fetchMaterials(video.id);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Không thể tải thông tin phụ đề của video."));
    } finally {
      setIsLoadingSegments(false);
    }
  };

  const videoThumbnailUrl = useMemo(
    () => resolveVideoThumbnail(selectedVideo),
    [selectedVideo]
  );

  // If the currently selected or edited material was deleted from the list, clear it
  useEffect(() => {
    if (
      selectedMaterial &&
      !isLoadingMaterials &&
      !materials.some((m) => m.id === selectedMaterial.id)
    ) {
      setSelectedMaterial(null);
    }
    if (
      editingMaterial &&
      !isLoadingMaterials &&
      !materials.some((m) => m.id === editingMaterial.id)
    ) {
      setEditingMaterial(null);
    }
  }, [materials, selectedMaterial, editingMaterial, isLoadingMaterials]);

  // Create Session (+ optional email invitations) Handler
  const handleCreateSession = async (data: {
    title: string;
    visibility: "Public" | "Private";
    scheduledStartAt: string;
    inviteEmails: string[];
  }) => {
    if (!selectedMaterial) return;

    try {
      setIsCreatingSession(true);
      setCreateSessionError(null);
      const createdRes: any = await shadowingSessionApi.createShadowingSession({
        materialId: selectedMaterial.id,
        title: data.title,
        visibility: data.visibility,
        scheduledStartAt: data.scheduledStartAt,
      });

      // Resolve newly created session ID
      let targetId: string | null =
        createdRes?.id ||
        (typeof createdRes === "string" && createdRes.length > 20
          ? createdRes
          : null);

      if (!targetId) {
        try {
          const mySessions = await shadowingSessionApi.getMyShadowingSessions({
            status: "Scheduled",
            pageSize: 20,
          });
          const matched =
            (mySessions.items || []).find(
              (s) =>
                s.material?.id === selectedMaterial.id && s.title === data.title
            ) || (mySessions.items || [])[0];
          targetId = matched?.id || null;
        } catch {
          targetId = null;
        }
      }

      if (targetId && data.inviteEmails.length > 0) {
        try {
          const inviteRes =
            await shadowingInvitationApi.createShadowingSessionInvitations(
              targetId,
              { emails: data.inviteEmails }
            );
          saveCreatedInvitations(targetId, inviteRes, data.inviteEmails);
          toast.success(
            `Tạo phòng thành công và đã mời ${data.inviteEmails.join(", ")} vào phòng!`
          );
        } catch (inviteErr: unknown) {
          toast.error(
            `Đã tạo phòng, nhưng gửi lời mời thất bại: ${getApiErrorMessage(
              inviteErr,
              "Bạn có thể gửi lại lời mời bên trong phòng."
            )}`
          );
        }
      } else {
        toast.success("Tạo phòng luyện tập thành công!");
      }

      if (targetId) {
        router.push(`/shadowing/${targetId}`);
      } else {
        router.push("/shadowing");
      }
    } catch (err: unknown) {
      const msg = getApiErrorMessage(
        err,
        "Không thể tạo phòng luyện tập. Vui lòng thử lại."
      );
      setCreateSessionError(msg);
      toast.error(msg);
    } finally {
      setIsCreatingSession(false);
    }
  };

  return (
    <div className="w-full min-h-[calc(100vh-1.5rem)] flex flex-col space-y-4 px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
      {/* Project Standard Breadcrumb Navigation */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap py-1"
        >
          <Link
            href="/video_library"
            className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors shrink-0 font-medium"
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            <span>Kho video</span>
          </Link>

          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

          <Link
            href="/shadowing"
            className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors shrink-0 font-medium"
          >
            Luyện tập Shadowing
          </Link>

          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

          <span className="font-semibold text-slate-800 dark:text-slate-200 shrink-0">
            Tạo phòng mới
          </span>
        </nav>
      </div>

      {/* Main Form Grid: Left (4 cols) Step 1 + Existing Materials (4/page); Right (8 cols) Step 2; Step 3 Pop-up */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Cột 1 (Bên trái): Chọn video + Các trích đoạn đã có (phân trang 4 trích đoạn/trang) */}
        <div className="lg:col-span-4 flex flex-col gap-6 h-full">
          <Step1VideoSelector
            selectedVideoId={selectedVideo?.id || null}
            onSelectVideo={handleSelectVideo}
            isLoadingSegments={isLoadingSegments}
            segmentCount={segments.length}
          />

          <ExistingMaterialsCard
            videoId={selectedVideo?.id || null}
            speakers={speakers}
            materials={materials}
            materialIdsWithSessions={materialIdsWithSessions}
            selectedMaterialId={selectedMaterial?.id || null}
            editingMaterialId={editingMaterial?.id || null}
            onSelectMaterial={(mat) => {
              setCreateSessionError(null);
              setEditingMaterial(null);
              setSelectedMaterial(mat);
            }}
            onEditMaterial={(mat) => {
              if (mat.id && materialIdsWithSessions.has(mat.id.toLowerCase())) {
                return;
              }
              setCreateSessionError(null);
              setSelectedMaterial(null);
              setEditingMaterial(mat);
            }}
            onRefreshMaterials={() =>
              selectedVideo && fetchMaterials(selectedVideo.id)
            }
            isLoadingMaterials={isLoadingMaterials}
          />
        </div>

        {/* Cột 2 (Bên phải): Hiển thị Bước 3 (Thiết lập phòng & mời email) khi đã chọn trích đoạn, ngược lại hiển thị Bước 2 (Tạo / Cập nhật trích đoạn) */}
        <div className="lg:col-span-8 flex flex-col h-full">
          {selectedMaterial ? (
            <Step3SessionCreator
              selectedMaterial={selectedMaterial}
              segments={segments}
              videoTitle={selectedVideo?.title}
              videoThumbnailUrl={videoThumbnailUrl}
              speakers={speakers}
              isCreating={isCreatingSession}
              submitError={createSessionError}
              onClose={() => {
                setCreateSessionError(null);
                setSelectedMaterial(null);
              }}
              onSubmit={handleCreateSession}
            />
          ) : (
            <Step2MaterialCreator
              video={selectedVideo}
              videoThumbnailUrl={videoThumbnailUrl}
              segments={segments}
              isLoadingSegments={isLoadingSegments}
              speakers={speakers}
              existingMaterialNames={materials
                .map((m) => m.name || "")
                .filter(Boolean)}
              editingMaterial={editingMaterial}
              onCancelEdit={() => setEditingMaterial(null)}
              onRefreshMaterials={() =>
                selectedVideo && fetchMaterials(selectedVideo.id)
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}

