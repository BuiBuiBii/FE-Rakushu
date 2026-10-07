"use client";

import React from "react";
import { UserProfile, JLPTLevel } from "@/types/profile";
import { TargetLevelBarChart } from "@/components/profile/target-level-bar-chart";
import { BarChart3 } from "lucide-react";

interface AnalyticsLearningSessionProps {
  profile: UserProfile;
  onUpdateTargetLevel?: (newTarget: JLPTLevel) => void;
}

export const AnalyticsLearningSession: React.FC<AnalyticsLearningSessionProps> = ({
  profile,
  onUpdateTargetLevel,
}) => {
  return (
    <section className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 flex items-center justify-center shadow-sm">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base md:text-lg font-black tracking-tight text-slate-900 dark:text-white uppercase">
              Thống kê &amp; Mục tiêu phiên học
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Analytics &amp; Learning Session
            </p>
          </div>
        </div>
      </div>

      {/* Main Analytics Container */}
      <div className="space-y-6">
        {/* 1. Bar Chart: Target Level N5 -> N1 (As designed in Boss's sketch) */}
        <TargetLevelBarChart
          currentTargetLevel={profile.jlptTarget || "N2"}
          onSelectTargetLevel={onUpdateTargetLevel}
        />
      </div>
    </section>
  );
};
