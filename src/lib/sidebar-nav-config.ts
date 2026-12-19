export type SidebarIconKey =
  | "layers"
  | "listVideo"
  | "folderKanban"
  | "history"
  | "brainCircuit"
  | "bookOpen"
  | "users2"
  | "barChart3"
  | "alertCircle";

export interface SidebarNavChildConfig {
  id: string;
  label: string;
  subtitle?: string;
  href: string;
  iconKey: SidebarIconKey;
}

export interface SidebarNavItemConfig {
  id: string;
  label: string;
  subtitle?: string;
  href: string;
  iconKey: SidebarIconKey;
  children?: SidebarNavChildConfig[];
}

export interface SidebarNavGroupConfig {
  id: string;
  label: string;
  items: SidebarNavItemConfig[];
}

export const SRS_SUB_NAV_ITEMS: SidebarNavChildConfig[] = [
  {
    id: "srs-vocabulary",
    label: "Kho từ vựng & Ôn tập",
    subtitle: "Sổ tay & thẻ SM-2",
    href: "/srs",
    iconKey: "bookOpen",
  },
  {
    id: "srs-history",
    label: "Lịch sử làm bài",
    subtitle: "Quiz & Flashcard",
    href: "/srs/history",
    iconKey: "history",
  },
];

export const SIDEBAR_NAV_GROUPS: SidebarNavGroupConfig[] = [
  {
    id: "video-learning",
    label: "Học qua Video",
    items: [
      {
        id: "video_library",
        label: "Kho Video",
        subtitle: "Thư viện bài học",
        href: "/video_library",
        iconKey: "layers",
      },
      {
        id: "my-videos",
        label: "Video của tôi",
        subtitle: "Quản lý & xử lý AI",
        href: "/my-videos",
        iconKey: "listVideo",
      },
      {
        id: "my-series",
        label: "Series bài học",
        subtitle: "Chuỗi video của tôi",
        href: "/my-series",
        iconKey: "folderKanban",
      },
      {
        id: "history",
        label: "Lịch sử đã xem",
        subtitle: "Từ vựng đã chạm",
        href: "/history",
        iconKey: "history",
      },
    ],
  },
  {
    id: "srs-speaking",
    label: "Ôn tập & Luyện nói",
    items: [
      {
        id: "srs-hub",
        label: "Ôn tập (SRS)",
        subtitle: "Trung tâm Ôn tập",
        href: "/srs",
        iconKey: "brainCircuit",
        children: SRS_SUB_NAV_ITEMS,
      },
      {
        id: "shadowing",
        label: "Luyện nói nhóm",
        subtitle: "Shadowing theo vai",
        href: "/shadowing",
        iconKey: "users2",
      },
    ],
  },
  {
    id: "progress-support",
    label: "Tiến độ & Hỗ trợ",
    items: [
      {
        id: "statistics",
        label: "Thống kê",
        subtitle: "Tiến độ & SRS",
        href: "/statistics",
        iconKey: "barChart3",
      },
      {
        id: "issues",
        label: "Báo cáo sự cố",
        subtitle: "Góp ý & Hỗ trợ",
        href: "/issues",
        iconKey: "alertCircle",
      },
    ],
  },
];

export function isNavItemActive(href: string, pathname: string): boolean {
  if (!pathname) return false;

  if (href === "/video_library") {
    return (
      pathname === "/video_library" ||
      pathname === "/" ||
      pathname.startsWith("/video_library/")
    );
  }

  if (href === "/srs") {
    return (
      (pathname === "/srs" || pathname.startsWith("/srs/")) &&
      !pathname.startsWith("/srs/history")
    );
  }

  if (href === "/srs/history") {
    return pathname === "/srs/history" || pathname.startsWith("/srs/history/");
  }

  if (href === "/statistics") {
    return (
      pathname === "/statistics" ||
      pathname.startsWith("/statistics/") ||
      pathname.startsWith("/shadowing-sessions")
    );
  }

  return pathname === href || pathname.startsWith(href + "/");
}

export function isSrsGroupActive(pathname: string): boolean {
  if (!pathname) return false;
  return pathname === "/srs" || pathname.startsWith("/srs/");
}
