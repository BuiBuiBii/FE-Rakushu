"use client";

import React from "react";
import { UserProfile, JLPTLevel } from "@/types/profile";
import { TargetLevelBarChart } from "@/components/profile/target-level-bar-chart";
import { ContentCategoryInterests } from "@/components/profile/content-category-interests";

interface AnalyticsLearningSessionProps {
  profile: UserProfile;
  onUpdateCurrentLevel?: (newLevel: JLPTLevel) => void;
  onUpdateTargetLevel?: (newTarget: JLPTLevel) => void;
}

export const AnalyticsLearningSession: React.FC<AnalyticsLearningSessionProps> = ({
  profile,
  onUpdateCurrentLevel,
  onUpdateTargetLevel,
}) => {
  const handleUpdate = onUpdateCurrentLevel || onUpdateTargetLevel;

  return (
    <section className="space-y-6">
      {/* Main Analytics Container */}
      <div className="space-y-6">
        {/* 1. Bar Chart: Current Level N5 -> N1 (As designed in Boss's sketch) */}
        <TargetLevelBarChart
          currentLevel={profile.currentLevel || "N2"}
          onSelectCurrentLevel={handleUpdate}
        />

        {/* 2. Content Category / Interests: #1, #2, #3 + Edit (As designed in Boss's sketch) */}
        <ContentCategoryInterests />
      </div>
    </section>
  );
};
