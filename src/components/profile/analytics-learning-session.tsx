"use client";

import React from "react";
import { UserProfile, JLPTLevel } from "@/types/profile";
import { TargetLevelBarChart } from "@/components/profile/target-level-bar-chart";
import { ContentCategoryInterests } from "@/components/profile/content-category-interests";

interface AnalyticsLearningSessionProps {
  profile: UserProfile;
  isEditing?: boolean;
  draftLevel?: JLPTLevel;
  draftInterests?: string[];
  onUpdateCurrentLevel?: (newLevel: JLPTLevel) => void;
  onUpdateTargetLevel?: (newTarget: JLPTLevel) => void;
  onToggleInterest?: (interestId: string) => void;
}

export const AnalyticsLearningSession: React.FC<AnalyticsLearningSessionProps> = ({
  profile,
  isEditing = false,
  draftLevel,
  draftInterests,
  onUpdateCurrentLevel,
  onUpdateTargetLevel,
  onToggleInterest,
}) => {
  const handleUpdate = onUpdateCurrentLevel || onUpdateTargetLevel;
  const activeLevel = isEditing && draftLevel ? draftLevel : (profile.currentLevel || "N2");
  const activeInterests = isEditing && draftInterests ? draftInterests : (profile.interests || []);

  return (
    <section className="space-y-6">
      {/* Main Analytics Container */}
      <div className="space-y-6">
        {/* 1. Bar Chart: Current Level N5 -> N1 (As designed in Boss's sketch) */}
        <TargetLevelBarChart
          currentLevel={activeLevel}
          isEditing={isEditing}
          onSelectCurrentLevel={handleUpdate}
        />

        {/* 2. Content Category / Interests: #1, #2, #3 + Edit (As designed in Boss's sketch) */}
        <ContentCategoryInterests
          isEditing={isEditing}
          selectedInterestIds={activeInterests}
          dailyLearningMinutes={profile.dailyLearningMinutes}
          sessionDurationMinutes={profile.sessionDurationMinutes}
          onToggleInterest={onToggleInterest}
        />
      </div>
    </section>
  );
};
