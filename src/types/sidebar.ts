import React from "react";

export interface NavChildItem {
  id: string;
  label: string;
  subtitle?: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface NavItem {
  id: string;
  label: string;
  subtitle?: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: {
    text: string;
    variant: "pill" | "circle";
  };
  children?: NavChildItem[];
}

export interface NavGroupSection {
  id: string;
  label: string;
  items: NavItem[];
}

export interface SidebarStreak {
  daysCount: number;
  isActive: boolean;
  weeklyDays: {
    label: string; // T2, T3, T4, T5, T6, T7, CN
    completed: boolean;
  }[];
}

