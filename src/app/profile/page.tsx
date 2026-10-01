"use client";

import React, { useState, useEffect } from "react";
import { ProfileHeader } from "@/components/profile/profile-header";
import { GenreWatchStatistics } from "@/components/profile/video-genre-interests";
import { RecentlyWatchedVideos } from "@/components/profile/recently-watched-videos";
import { EditProfileModal } from "@/components/profile/edit-profile-modal";
import {
  MOCK_USER_PROFILE,
  MOCK_RECENT_VIDEOS,
  DEFAULT_TIME_FILTER,
  getFilteredGenreStats,
} from "@/services/profile-data";
import { UserProfile, TimeFilterOption } from "@/types/profile";

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile>(MOCK_USER_PROFILE);
  const [recentVideos] = useState(MOCK_RECENT_VIDEOS);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Time Filter State - defaults to current month (Tháng 10, 2026)
  const [timeFilter, setTimeFilter] = useState<TimeFilterOption>(DEFAULT_TIME_FILTER);

  // Load persisted filter from active session if present
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("rakushu_profile_time_filter");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.scope) {
          setTimeFilter(parsed);
        }
      }
    } catch {
      // Ignore sessionStorage errors
    }
  }, []);

  // Update time filter handler with session storage persistence
  const handleTimeFilterChange = (newFilter: TimeFilterOption) => {
    setTimeFilter(newFilter);
    try {
      sessionStorage.setItem("rakushu_profile_time_filter", JSON.stringify(newFilter));
    } catch {
      // Ignore sessionStorage errors
    }
  };

  // Compute filtered stats dynamically
  const filteredData = getFilteredGenreStats(timeFilter);

  // Show transient toast notification
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Update profile handler
  const handleUpdateProfile = (updatedData: Partial<UserProfile>) => {
    setProfile((prev) => ({
      ...prev,
      ...updatedData,
    }));
    triggerToast("Hồ sơ học viên đã được cập nhật thành công!");
  };

  return (
    <div className="w-full space-y-7 pb-12">
      {/* 1. Profile Header Banner */}
      <ProfileHeader
        profile={profile}
        onOpenEditModal={() => setIsEditModalOpen(true)}
      />

      {/* 2. Detailed Genre Watch Statistics Section with Time Filter Popup */}
      <GenreWatchStatistics
        stats={filteredData.stats}
        totalImmersionHours={profile.totalImmersionHours}
        currentFilter={timeFilter}
        onFilterChange={handleTimeFilterChange}
        periodLabel={filteredData.periodLabel}
        filteredHours={filteredData.totalHours}
        allTimeHours={profile.totalImmersionHours}
        activeSessionMinutes={filteredData.activeSessionMinutes}
      />

      {/* 3. Recently Watched Videos Section */}
      <RecentlyWatchedVideos
        videos={recentVideos}
        totalImmersionHours={profile.totalImmersionHours}
      />

      {/* 4. Edit Profile Modal */}
      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        profile={profile}
        onSave={handleUpdateProfile}
      />

      {/* Transient Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl border border-slate-700 animate-in fade-in slide-in-from-bottom-2 duration-200 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
