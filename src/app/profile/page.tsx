"use client";

import React, { useState } from "react";
import { ProfileHeader } from "@/components/profile/profile-header";
import { SavedVideosAndSeries } from "@/components/profile/saved-videos-and-series";
import { RecentlyWatchedVideos } from "@/components/profile/recently-watched-videos";
import { EditProfileModal } from "@/components/profile/edit-profile-modal";
import {
  MOCK_USER_PROFILE,
  MOCK_RECENT_VIDEOS,
} from "@/services/profile-data";
import { UserProfile } from "@/types/profile";

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile>(MOCK_USER_PROFILE);
  const [recentVideos] = useState(MOCK_RECENT_VIDEOS);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

      {/* 2. Saved Videos & Custom Learning Series */}
      <SavedVideosAndSeries onToast={triggerToast} />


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
