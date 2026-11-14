"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Users2, Sparkles, CheckCircle2 } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import {
  videoApi,
  speakerApi,
  shadowingApi,
  shadowingSessionApi,
  profileApi,
} from "@/api";
import { LearnerVideoItem } from "@/types/video-api";
import { SpeakerDto } from "@/types/speaker";
import { ShadowingMaterialDto } from "@/types/shadowing";
import { LearnerProfileResponse } from "@/types/profile";
import {
  Step1VideoSelector,
  Step2MaterialCreator,
  Step3SessionCreator,
} from "@/components/shadowing/create";

export default function CreateShadowingSessionPage() {
  const router = useRouter();

  // Current User
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // Step 1: Selected Video & Data
  const [selectedVideo, setSelectedVideo] = useState<LearnerVideoItem | null>(null);
  const [segments, setSegments] = useState<any[]>([]);
  const [speakers, setSpeakers] = useState<SpeakerDto[]>([]);
  const [isLoadingSegments, setIsLoadingSegments] = useState(false);

  // Step 2: Materials of Selected Video
  const [materials, setMaterials] = useState<ShadowingMaterialDto[]>([]);
  const [selectedMaterial, setSelectedMaterial] = useState<ShadowingMaterialDto | null>(null);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(false);

  // Step 3: Creating Session
  const [isCreatingSession, setIsCreatingSession] = useState(false);

  // Fetch Current User
  useEffect(() => {
    profileApi
      .getProfile<LearnerProfileResponse>()
      .then((res) => {
        if (res?.id) setCurrentUserId(res.id);
      })
      .catch(() => {});
  }, []);

  // Fetch Materials for Selected Video
  const fetchMaterials = useCallback(async (videoId: string) => {
    try {
      setIsLoadingMaterials(true);
      const res = await shadowingApi.getShadowingMaterials(videoId, {
        pageSize: 50,
        linePageSize: 1,
      });
      const items = res.items || [];
      setMaterials(items);
    } catch {
      setMaterials([]);
    } finally {
      setIsLoadingMaterials(false);
    }
  }, []);

  // Handle Video Selection
  const handleSelectVideo = async (video: LearnerVideoItem | null) => {
    setSelectedVideo(video);
    setSelectedMaterial(null);
    setSegments([]);
    setSpeakers([]);
    setMaterials([]);

    if (!video) return;

    try {
      setIsLoadingSegments(true);

      // Helper to fetch all segments without exceeding backend max pageSize (100)
      const fetchAllSegments = async () => {
        let page = 1;
        let all: any[] = [];
        while (page <= 20) {
          const res = await videoApi.getTranscriptLearning(video.id, {
            pageNumber: page,
            pageSize: 100,
          });
          const items = (res as any)?.items || [];
          all = all.concat(items);
          if (!res?.hasNextPage || items.length === 0) break;
          page++;
        }
        return all;
      };

      // Fetch segments and speakers in parallel
      const [segItems, spkRes] = await Promise.all([
        fetchAllSegments().catch(() => []),
        speakerApi.getVideoSpeakers(video.id).catch(() => []),
      ]);

      const sortedSegs = (segItems || []).sort(
        (a: any, b: any) => (a.sequence || 0) - (b.sequence || 0)
      );
      setSegments(sortedSegs);
      setSpeakers(spkRes || []);

      // Load materials
      await fetchMaterials(video.id);
    } catch (err: any) {
      toast.error(err?.message || "Không thể tải thông tin phụ đề của video.");
    } finally {
      setIsLoadingSegments(false);
    }
  };

  // Create Session Handler
  const handleCreateSession = async (data: {
    title: string;
    visibility: "Public" | "Private";
    scheduledStartAt: string;
  }) => {
    if (!selectedMaterial) return;

    try {
      setIsCreatingSession(true);
      const createdRes: any = await shadowingSessionApi.createShadowingSession({
        materialId: selectedMaterial.id,
        title: data.title,
        visibility: data.visibility,
        scheduledStartAt: data.scheduledStartAt,
      });

      toast.success("Tạo phòng luyện tập thành công!");

      // If created session ID is returned directly
      if (createdRes?.id || (typeof createdRes === "string" && createdRes.length > 20)) {
        const targetId = createdRes.id || createdRes;
        router.push(`/shadowing/${targetId}`);
        return;
      }

      // Fallback: Query my newest scheduled session
      try {
        const mySessions = await shadowingSessionApi.getMyShadowingSessions({
          status: "Scheduled",
          pageSize: 20,
        });
        const matched = (mySessions.items || []).find(
          (s) => s.material?.id === selectedMaterial.id && s.title === data.title
        ) || (mySessions.items || [])[0];

        if (matched) {
          router.push(`/shadowing/${matched.id}`);
        } else {
          router.push("/shadowing");
        }
      } catch {
        router.push("/shadowing");
      }
    } catch (err: any) {
      toast.error(err?.message || "Không thể tạo phòng. Vui lòng thử lại.");
    } finally {
      setIsCreatingSession(false);
    }
  };

  return (
    <div className="w-full space-y-5 px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
      <Toaster position="top-right" />

      {/* Navigation Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div className="flex items-center gap-3">
          <Link
            href="/shadowing"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all shadow-2xs"
            title="Quay lại Sảnh chờ"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              Tạo phòng Luyện nói phân vai
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cắt đoạn hội thoại từ video bài học và tạo phòng để cùng luyện tập
            </p>
          </div>
        </div>

        {/* Steps Breadcrumb Indicator */}
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 shrink-0">
          <span
            className={
              selectedVideo
                ? "text-[#5B8267] dark:text-emerald-400"
                : "text-slate-700 dark:text-slate-200"
            }
          >
            1. Chọn video
          </span>
          <span>→</span>
          <span
            className={
              selectedMaterial
                ? "text-[#5B8267] dark:text-emerald-400"
                : selectedVideo
                ? "text-slate-700 dark:text-slate-200"
                : "text-slate-400"
            }
          >
            2. Trích đoạn
          </span>
          <span>→</span>
          <span
            className={
              selectedMaterial
                ? "text-slate-700 dark:text-slate-200"
                : "text-slate-400"
            }
          >
            3. Thiết lập phòng
          </span>
        </div>
      </div>

      {/* Main Form Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Cột 1: Chọn video */}
        <Step1VideoSelector
          selectedVideoId={selectedVideo?.id || null}
          onSelectVideo={handleSelectVideo}
          isLoadingSegments={isLoadingSegments}
          segmentCount={segments.length}
        />

        {/* Cột 2: Tạo hoặc chọn trích đoạn (Material) */}
        <Step2MaterialCreator
          videoId={selectedVideo?.id || null}
          segments={segments}
          speakers={speakers}
          materials={materials}
          selectedMaterialId={selectedMaterial?.id || null}
          onSelectMaterial={(mat) => setSelectedMaterial(mat)}
          onRefreshMaterials={() => selectedVideo && fetchMaterials(selectedVideo.id)}
          isLoadingMaterials={isLoadingMaterials}
        />

        {/* Cột 3: Tạo phòng (Session) */}
        <Step3SessionCreator
          selectedMaterial={selectedMaterial}
          videoTitle={selectedVideo?.title}
          isCreating={isCreatingSession}
          onSubmit={handleCreateSession}
        />
      </div>
    </div>
  );
}

