import {
  AdminUserAccount,
  AccountStats,
  AccountStatus,
  AdminUserAccountDetail,
} from "@/types/admin";

export const INITIAL_ADMIN_ACCOUNTS: AdminUserAccount[] = [
  {
    id: "usr_002",
    name: "Trần Thị Bích",
    email: "bich.tran@example.com",
    role: "curator",
    status: "active",
    tier: "pro",
    createdAt: "2024-02-01",
    lastActiveAt: "10 phút trước",
  },
  {
    id: "usr_005",
    name: "Vũ Hải Đăng",
    email: "dang.vu@example.com",
    role: "admin",
    status: "active",
    tier: "pro",
    createdAt: "2023-11-05",
    lastActiveAt: "Vừa xong",
  },
  {
    id: "usr_008",
    name: "Bùi Phương Thảo",
    email: "thao.bui@example.com",
    role: "curator",
    status: "active",
    tier: "pro",
    createdAt: "2024-01-10",
    lastActiveAt: "30 phút trước",
  },
];

export function calculateAccountStats(accounts: AdminUserAccount[]): AccountStats {
  return {
    total: accounts.length,
    active: accounts.filter((a) => a.status === "active").length,
    suspended: accounts.filter((a) => a.status === "suspended").length,
    banned: accounts.filter((a) => a.status === "banned").length,
  };
}

export function getAdminUserDetail(userId: string): AdminUserAccountDetail | null {
  if (!userId) return null;

  const user = INITIAL_ADMIN_ACCOUNTS.find((u) => u.id === userId);
  if (!user) return null;

  const isPro = user.tier === "pro";
  const isBasic = user.tier === "basic";

  return {
    ...user,
    phone: "09" + String(10000000 + (parseInt(user.id.replace(/\D/g, "") || "1", 10) * 876543) % 90000000),
    deviceInfo: "Chrome 122 (Windows 11 Pro) • Desktop Web Player",
    lastLoginIp: "118.69.182." + (10 + (parseInt(user.id.replace(/\D/g, "") || "1", 10) * 17) % 200),
    learningStats: {
      videosWatched: isPro ? 48 : isBasic ? 16 : 3,
      totalHoursWatched: isPro ? 32.5 : isBasic ? 11.2 : 1.8,
      cardsMastered: isPro ? 312 : isBasic ? 42 : 12,
      srsAccuracyRate: isPro ? 91.5 : isBasic ? 84.0 : 76.5,
      currentStreakDays: isPro ? 19 : isBasic ? 6 : 1,
      aiQueriesUsedToday: isPro ? 24 : isBasic ? 11 : 3,
      aiQueriesLimit: isPro ? "unlimited" : isBasic ? 15 : 3,
      monthlyVideosUsed: isPro ? 38 : isBasic ? 14 : 3,
      monthlyVideosLimit: isPro ? "unlimited" : isBasic ? 20 : 3,
      srsCardsCount: isPro ? 480 : isBasic ? 45 : 18,
      srsCardsLimit: isPro ? "unlimited" : isBasic ? 50 : 20,
    },
    recentActivities: [
      {
        id: "act_1",
        type: "watch",
        title: "Xem video bài học tương tác",
        description: "Anime Shingeki no Kyojin Tập 1 - Đã tương tác phụ đề Furigana & tra cứu 14 từ",
        timestamp: "Hôm nay, 10:15",
      },
      {
        id: "act_2",
        type: "ai_query",
        title: "Hỏi Trợ lý AI ngữ cảnh",
        description: "Giải thích sắc thái kính ngữ Keigo trong đoạn hội thoại anime",
        timestamp: "Hôm nay, 09:40",
      },
      {
        id: "act_3",
        type: "srs_review",
        title: "Hoàn thành phiên ôn tập Flashcard SRS",
        description: "Ôn tập 25 thẻ từ vựng với thuật toán SM-2 (Độ chính xác: 92%)",
        timestamp: "Hôm qua, 20:30",
      },
      {
        id: "act_4",
        type: "login",
        title: "Đăng nhập hệ thống thành công",
        description: "Xác thực bảo mật qua JWT từ Chrome trên Windows",
        timestamp: "Hôm qua, 18:22",
      },
    ],
    billingHistory: [
      {
        id: "bill_01",
        planName: isPro ? "Gói Immersion Pro (Năm)" : isBasic ? "Gói Cơ Bản (Tháng)" : "Gói Dùng Thử Miễn Phí",
        amount: isPro ? 4404000 : isBasic ? 190000 : 0,
        formattedAmount: isPro ? "4.404.000 ₫" : isBasic ? "190.000 ₫" : "0 ₫",
        billingCycle: isPro ? "Hàng năm (-25%)" : isBasic ? "Hàng tháng" : "Miễn phí",
        status: "completed",
        date: user.createdAt,
      },
    ],
  };
}

