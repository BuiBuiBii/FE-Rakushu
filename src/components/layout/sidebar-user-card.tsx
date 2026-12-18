"use client";

import React, { useEffect, useState } from "react";
import { getAccessToken, profileApi } from "@/api";
import { decodeJwtPayload } from "@/lib/role-auth";
import { cn } from "@/lib/utils";

interface SidebarUserSummary {
  fullName: string;
  subtitle: string;
  email?: string;
  avatarUrl?: string;
}

interface SidebarUserCardProps {
  isExpanded: boolean;
  variant: "curator" | "admin";
}

function getInitials(name: string, email?: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0][0].toUpperCase();
  }
  if (email && email.length >= 2) {
    return email.slice(0, 2).toUpperCase();
  }
  return "U";
}

function resolveDisplayableAvatarUrl(raw?: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "default_avatar") return undefined;
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("/")
  ) {
    return trimmed;
  }
  return undefined;
}

function readTokenUserFallback(variant: "curator" | "admin"): SidebarUserSummary {
  const defaultTitle = variant === "curator" ? "Chuyên viên ngôn ngữ" : "Quản trị viên";
  const token = getAccessToken();
  const payload = token ? decodeJwtPayload(token) : null;
  const email =
    (payload?.email as string | undefined) ||
    (payload?.["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"] as
      | string
      | undefined) ||
    "";
  const fullName =
    (payload?.fullName as string | undefined) ||
    (payload?.name as string | undefined) ||
    (payload?.["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"] as
      | string
      | undefined) ||
    (email ? email.split("@")[0] : "") ||
    (variant === "curator" ? "Curator" : "Admin");

  return {
    fullName,
    subtitle: email || defaultTitle,
    email: email || undefined,
  };
}

export function SidebarUserCard({ isExpanded, variant }: SidebarUserCardProps) {
  const defaultName = variant === "curator" ? "Curator" : "Admin";
  const defaultTitle =
    variant === "curator" ? "Chuyên viên ngôn ngữ" : "Quản trị viên";
  const [user, setUser] = useState<SidebarUserSummary>({
    fullName: defaultName,
    subtitle: defaultTitle,
  });
  const [avatarLoadError, setAvatarLoadError] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setUser(readTokenUserFallback(variant));

    profileApi
      .getProfile<Record<string, any>>()
      .then((res) => {
        if (!isMounted || !res) return;
        const data = (res as any)?.data ?? res;
        const email =
          typeof data?.email === "string" ? data.email.trim() : "";
        const fullName =
          (typeof data?.fullName === "string" && data.fullName.trim()) ||
          (typeof data?.name === "string" && data.name.trim()) ||
          (email ? email.split("@")[0] : "") ||
          (variant === "curator" ? "Curator" : "Admin");
        const roleLabel =
          (typeof data?.role?.name === "string" && data.role.name.trim()) ||
          defaultTitle;
        const avatarUrl =
          resolveDisplayableAvatarUrl(data?.profile?.avatar) ||
          resolveDisplayableAvatarUrl(data?.avatarUrl) ||
          resolveDisplayableAvatarUrl(data?.avatar);

        setAvatarLoadError(false);
        setUser({
          fullName,
          subtitle: email || roleLabel,
          email: email || undefined,
          avatarUrl,
        });
      })
      .catch(() => {
        // Giữ thông tin fallback từ JWT nếu gọi API hồ sơ thất bại
      });

    return () => {
      isMounted = false;
    };
  }, [variant]);

  const initials = getInitials(user.fullName, user.email);
  const tooltipText = user.email
    ? `${user.fullName} (${user.email})`
    : user.fullName;

  return (
    <div
      className={cn(
        "flex items-center rounded-2xl transition-all duration-300 ease-out overflow-hidden",
        isExpanded
          ? "p-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800"
          : "p-0 bg-transparent border-transparent"
      )}
    >
      {user.avatarUrl && !avatarLoadError ? (
        <img
          src={user.avatarUrl}
          alt={user.fullName}
          title={tooltipText}
          onError={() => setAvatarLoadError(true)}
          className={cn(
            "box-border w-10 h-10 rounded-full border-2 object-cover shrink-0 mx-0.5",
            variant === "curator"
              ? "border-slate-200 shadow-sm dark:border-slate-800/80"
              : "border-slate-200 shadow-md dark:border-slate-800/80"
          )}
        />
      ) : (
        <div
          className={cn(
            "box-border w-10 h-10 rounded-full border-2 font-bold text-xs flex items-center justify-center shrink-0 mx-0.5",
            variant === "curator"
              ? "border-[#a3c4ad] bg-[#e2ede5] text-[#395342] shadow-sm dark:border-[#7da78c]/65 dark:bg-[#27372e] dark:text-[#c7dccd]"
              : "border-[#a3c4ad] bg-gradient-to-tr from-[#5B8267] to-[#466850] text-white shadow-md dark:border-[#7da78c]/65"
          )}
          title={tooltipText}
        >
          {initials}
        </div>
      )}

      <div
        className={cn(
          "flex flex-col min-w-0 whitespace-nowrap overflow-hidden transition-all duration-300 ease-out",
          isExpanded
            ? "opacity-100 max-w-[160px] translate-x-0 ml-2.5 pointer-events-auto delay-75"
            : "opacity-0 max-w-0 -translate-x-2 ml-0 pointer-events-none"
        )}
      >
        <p className="text-xs font-bold truncate text-slate-800 dark:text-white">
          {user.fullName}
        </p>
        <p className="text-[11px] truncate text-slate-500 dark:text-slate-400">
          {user.subtitle}
        </p>
      </div>
    </div>
  );
}
