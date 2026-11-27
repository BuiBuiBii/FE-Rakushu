"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  User,
  Shield,
  BookOpen,
  UserCheck,
  Clock,
  Calendar,
  Mail,
  Phone,
  Monitor,
  Globe,
  Flame,
  CheckCircle2,
  AlertTriangle,
  PlayCircle,
  Bot,
  Layers,
  CreditCard,
  Edit2,
  Lock,
  Unlock,
  AlertOctagon,
  TrendingUp,
} from "lucide-react";
import { AdminUserAccount, AdminUserAccountDetail, AccountStatus, UserRole, UserDetailResponse, ApiUserStatus } from "@/types/admin";
import { INITIAL_ADMIN_ACCOUNTS, getAdminUserDetail } from "@/services/admin-data";
import { adminApi } from "@/api";
import { SubscriptionItem } from "@/types/subscription-api";
import { AccountStatusBadge } from "@/components/admin/account-status-badge";
import { AccountStatusModal } from "@/components/admin/account-status-modal";
import {
  AdminUserDetailTabKey,
  USER_DETAIL_TAB_LABELS,
  UserDetailTabs,
} from "@/components/admin/user-detail-tabs";
import {
  AdminBreadcrumb,
  type AdminBreadcrumbItem,
} from "@/components/admin/admin-breadcrumb";
import {
  fetchUserSubscriptions,
  getActiveUserSubscriptions,
} from "@/components/admin/user-subscription-helpers";
import { cn } from "@/lib/utils";

export default function AdminUserDetailPage({ params }: { params?: { userId?: string } }) {
  const routeParams = useParams();
  const router = useRouter();
  const userId = params?.userId || (routeParams?.userId as string);

  const rawId = (Array.isArray(userId) ? userId[0] : userId) || "";
  const [userApiData, setUserApiData] = useState<UserDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [userOverride, setUserOverride] = useState<Partial<AdminUserAccountDetail> | null>(null);

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activePlans, setActivePlans] = useState<SubscriptionItem[]>([]);
  const [isLoadingPlan, setIsLoadingPlan] = useState<boolean>(true);
  const [selectedTab, setSelectedTab] =
    useState<AdminUserDetailTabKey | null>(null);
  const [tabSubBreadcrumbs, setTabSubBreadcrumbs] = useState<
    AdminBreadcrumbItem[]
  >([]);
  const [tabResetSignal, setTabResetSignal] = useState(0);

  const handleSubBreadcrumbChange = useCallback(
    (items: AdminBreadcrumbItem[]) => {
      setTabSubBreadcrumbs(items);
    },
    []
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isSubTab = (
      val: string | null
    ): val is Exclude<AdminUserDetailTabKey, "overview"> =>
      val === "videos" ||
      val === "conversations" ||
      val === "shadowing" ||
      val === "subscriptions";

    const params = new URLSearchParams(window.location.search);
    const initialTab = params.get("tab");
    if (isSubTab(initialTab)) {
      setSelectedTab(initialTab);
    }

    const handlePopState = () => {
      const nextParams = new URLSearchParams(window.location.search);
      const nextTab = nextParams.get("tab");
      setSelectedTab(isSubTab(nextTab) ? nextTab : null);
      setTabSubBreadcrumbs([]);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const handleSelectTab = (tab: AdminUserDetailTabKey | null) => {
    // Tab "Tổng quan & Hồ sơ" là mặc định tại trang hiện tại, không điều hướng sang chế độ riêng
    const nextTab = tab === "overview" ? null : tab;
    if (nextTab === selectedTab) return;
    setSelectedTab(nextTab);
    setTabSubBreadcrumbs([]);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (nextTab) {
        url.searchParams.set("tab", nextTab);
      } else {
        url.searchParams.delete("tab");
      }
      window.history.pushState({}, "", `${url.pathname}${url.search}`);
    }
  };

  useEffect(() => {
    if (!rawId) return;
    let cancelled = false;
    const fetchUser = async () => {
      try {
        setIsLoading(true);
        setIsLoadingPlan(true);
        const data = await adminApi.getUserById(rawId);
        if (cancelled) return;
        setUserApiData(data);
        setIsLoading(false);

        try {
          const subs = await fetchUserSubscriptions(rawId, data?.email);
          if (!cancelled) {
            setActivePlans(getActiveUserSubscriptions(subs));
          }
        } catch {
          if (!cancelled) setActivePlans([]);
        } finally {
          if (!cancelled) setIsLoadingPlan(false);
        }
      } catch (err) {
        console.error("Lỗi khi tải thông tin user từ API:", err);
        if (!cancelled) {
          setIsLoading(false);
          setIsLoadingPlan(false);
        }
      }
    };
    fetchUser();
    return () => {
      cancelled = true;
    };
  }, [rawId]);

  const baseUser = useMemo(() => {
    if (userApiData) {
      const roleCode = userApiData.role?.code?.toLowerCase() || userApiData.role?.name?.toLowerCase() || "";
      let role: UserRole = "learner";
      if (roleCode.includes("admin")) role = "admin";
      else if (roleCode.includes("curator")) role = "curator";

      const statusCode = userApiData.status?.toLowerCase() || "active";
      let status: AccountStatus = "active";
      if (statusCode === "suspended" || statusCode === "locked" || statusCode === "inactive") {
        status = "suspended";
      } else if (statusCode === "banned") {
        status = "banned";
      }

      return {
        id: userApiData.id,
        name: userApiData.fullName || "Người dùng",
        email: userApiData.email,
        role,
        status,
        tier: "free" as const,
        avatarUrl: userApiData.profile?.avatar,
        createdAt: userApiData.createdAt ? new Date(userApiData.createdAt).toLocaleDateString("vi-VN") : "Chưa có",
        lastActiveAt: userApiData.updatedAt ? new Date(userApiData.updatedAt).toLocaleDateString("vi-VN") : "Gần đây",
        learningStats: {
          videosWatched: 0,
          totalHoursWatched: 0,
          cardsMastered: 0,
          srsAccuracyRate: 100,
          currentStreakDays: 0,
          aiQueriesUsedToday: 0,
          aiQueriesLimit: "unlimited" as const,
          monthlyVideosUsed: 0,
          monthlyVideosLimit: "unlimited" as const,
          srsCardsCount: 0,
          srsCardsLimit: "unlimited" as const,
        },
        recentActivities: [],
        billingHistory: [],
      };
    }
    return rawId ? getAdminUserDetail(rawId) : null;
  }, [userApiData, rawId]);

  const userDetail = baseUser ? (userOverride ? { ...baseUser, ...userOverride } : baseUser) : null;

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12">
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại danh sách tài khoản</span>
        </Link>
        <div className="text-center py-24 bg-white dark:bg-[#151f2b] rounded-3xl border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 border-3 border-[#5B8267] border-t-transparent rounded-full animate-spin" />
          <p className="font-semibold text-slate-700 dark:text-slate-200 text-sm">
            Đang tải dữ liệu tài khoản từ máy chủ...
          </p>
        </div>
      </div>
    );
  }

  if (!userDetail) {
    return (
      <div className="space-y-6 pb-12">
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại danh sách tài khoản</span>
        </Link>
        <div className="text-center py-20 bg-white dark:bg-[#151f2b] rounded-3xl border border-slate-200 dark:border-slate-800">
          <p className="font-bold text-slate-800 dark:text-white text-base">
            Không tìm thấy thông tin tài khoản
          </p>
          <p className="text-xs text-slate-400 mt-1">Mã định danh: {userId}</p>
        </div>
      </div>
    );
  }

  const handleSaveStatus = async (id: string, newStatus: AccountStatus, reason?: string) => {
    let apiStatus: ApiUserStatus = "Active";
    if (newStatus === "suspended") apiStatus = "Inactive";
    else if (newStatus === "banned") apiStatus = "Banned";

    try {
      await adminApi.updateUserStatus(id, { status: apiStatus });
      setUserOverride({
        ...userDetail,
        status: newStatus,
        statusReason: newStatus === "active" ? undefined : reason,
        statusUpdatedAt: new Date().toISOString().split("T")[0],
      });

      const statusLabels: Record<AccountStatus, string> = {
        active: "Hoạt động (Active)",
        suspended: "Tạm khóa / Vô hiệu hóa (Inactive)",
        banned: "Đã khóa (Banned)",
      };
      setToastMessage(`Đã cập nhật trạng thái của "${userDetail.name}" thành "${statusLabels[newStatus]}"`);
    } catch (err: any) {
      console.error("Lỗi cập nhật trạng thái tài khoản:", err);
      const errMsg = err?.response?.data?.message || err?.message || "Không thể cập nhật trạng thái tài khoản.";
      setToastMessage(`Lỗi: ${errMsg}`);
    } finally {
      setTimeout(() => setToastMessage(null), 3500);
    }
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case "admin":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/40">
            <Shield className="w-3 h-3 text-purple-600 dark:text-purple-400" />
            Quản trị viên
          </span>
        );
      case "curator":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40">
            <BookOpen className="w-3 h-3 text-sky-600 dark:text-sky-400" />
            Biên tập viên
          </span>
        );
      case "learner":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
            <UserCheck className="w-3 h-3 text-slate-500" />
            Học viên
          </span>
        );
    }
  };

  const getTierBadge = (tier: string) => {
    switch (tier) {
      case "pro":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45">
            Gói Immersion Pro (VIP)
          </span>
        );
      case "basic":
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45">
            Gói Cơ Bản
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-slate-500 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            Gói Miễn Phí
          </span>
        );
    }
  };

  const renderPlanBadges = () => {
    if (isLoadingPlan) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 animate-pulse">
          Đang kiểm tra gói...
        </span>
      );
    }

    if (activePlans.length > 0) {
      return activePlans.map((sub) => {
        const planName = sub.plan?.name || sub.plan?.code || "Gói đang dùng";
        return (
          <span
            key={sub.id}
            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45"
          >
            Gói: {planName}
          </span>
        );
      });
    }

    return getTierBadge(userDetail.tier);
  };

  const { learningStats } = userDetail;
  const effectiveBreadcrumbTab =
    userDetail.role === "curator"
      ? selectedTab === "videos"
        ? "videos"
        : null
      : selectedTab;

  return (
    <div className="space-y-6 pb-16 animate-fadeIn">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-slate-900 text-white dark:bg-white dark:text-slate-900 rounded-2xl shadow-xl border border-slate-700/50 dark:border-slate-200 animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-[#a3c4ad] dark:text-[#5B8267] shrink-0" />
          <p className="text-sm font-medium">{toastMessage}</p>
        </div>
      )}

      {/* Top Breadcrumb & Action */}
      <AdminBreadcrumb
        items={[
          { label: "Quản lý trạng thái tài khoản", href: "/admin/users" },
          {
            label: userDetail.name,
            onClick: effectiveBreadcrumbTab
              ? () => handleSelectTab(null)
              : undefined,
          },
          ...(effectiveBreadcrumbTab
            ? [
                {
                  label: USER_DETAIL_TAB_LABELS[effectiveBreadcrumbTab],
                  onClick:
                    tabSubBreadcrumbs.length > 0
                      ? () => setTabResetSignal((n) => n + 1)
                      : undefined,
                },
                ...tabSubBreadcrumbs,
              ]
            : []),
        ]}
        rightSlot={
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 py-2 px-3.5 rounded-xl text-xs font-bold text-white bg-[#5B8267] hover:bg-[#476852] transition-colors shadow-sm cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Đổi trạng thái tài khoản</span>
          </button>
        }
      />

      {/* 1. Header Profile Banner */}
      <div className="bg-white dark:bg-[#151f2b] rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* Avatar and Primary Identity */}
          <div className="flex items-start sm:items-center gap-4">
            <div className="relative">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-[#5B8267]/20 to-[#2E90D9]/20 dark:from-[#27372e] dark:to-[#1d2e3a] text-[#5B8267] dark:text-[#c7dccd] font-black text-2xl sm:text-3xl flex items-center justify-center border border-slate-200 dark:border-[#7da78c]/45 shadow-sm">
                {userDetail.name.charAt(0)}
              </div>
              <span
                className={cn(
                  "absolute -bottom-1 -right-1 w-4 h-4 rounded-full ring-4 ring-white dark:ring-[#151f2b]",
                  userDetail.status === "active"
                    ? "bg-[#5B8267] dark:bg-[#7da78c]"
                    : userDetail.status === "suspended"
                      ? "bg-amber-500"
                      : "bg-rose-500"
                )}
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {userDetail.name}
                </h1>
                <AccountStatusBadge status={userDetail.status} />
                {userDetail.role !== "curator" && renderPlanBadges()}
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                <span className="font-mono text-slate-400">{userDetail.id}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5" />
                  {userDetail.email}
                </span>
                {userDetail.phone && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-mono">
                      <Phone className="w-3.5 h-3.5" />
                      {userDetail.phone}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                {getRoleBadge(userDetail.role)}
                <span className="text-[11px] text-slate-400">
                  Đã tham gia ngày: {userDetail.createdAt}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Last Active / Security Alert */}
          <div className="flex md:flex-col items-center md:items-end justify-between md:justify-center border-t md:border-t-0 pt-4 md:pt-0 border-slate-100 dark:border-slate-800 text-xs">
            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <Clock className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Hoạt động gần nhất: </span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {userDetail.lastActiveAt}
              </span>
            </div>

            {userDetail.statusReason && userDetail.status !== "active" && (
              <div className="mt-2 p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/50 text-[11px] text-amber-800 dark:text-amber-300 max-w-sm">
                <p className="font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 text-amber-500" />
                  Lý do ghi nhận:
                </p>
                <p className="mt-0.5">{userDetail.statusReason}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Data Tabs Workspace */}
      <UserDetailTabs
        userId={userDetail.id}
        userName={userDetail.name}
        userEmail={userDetail.email}
        userRole={userDetail.role}
        activeTab={selectedTab}
        onSelectTab={(tab) => handleSelectTab(tab)}
        onSubBreadcrumbChange={handleSubBreadcrumbChange}
        subResetSignal={tabResetSignal}
        overviewContent={
          <div className="space-y-6">
            {/* Thông tin hồ sơ & Mục tiêu học tập từ API */}
            {userApiData?.profile && (
              <div className="bg-white dark:bg-[#151f2b] rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#5B8267]" />
                  <span>Hồ sơ & Mục tiêu học tập</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-400 block font-medium mb-1">Trình độ JLPT</span>
                    <span className="font-bold text-sm text-slate-800 dark:text-slate-100">
                      {userApiData.profile.level?.code || "Chưa thiết lập"} {userApiData.profile.level?.name ? `(${userApiData.profile.level.name})` : ""}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-400 block font-medium mb-1">Mục tiêu học hàng ngày</span>
                    <span className="font-bold text-sm text-[#5B8267] dark:text-[#b5dec0]">
                      {userApiData.profile.dailyLearningMinutes || 0} phút/ngày
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-400 block font-medium mb-1">Thời lượng mỗi phiên</span>
                    <span className="font-bold text-sm text-slate-800 dark:text-slate-100">
                      {userApiData.profile.sessionDurationMinutes || 0} phút/phiên
                    </span>
                  </div>
                </div>
                {userApiData.profile.interests && userApiData.profile.interests.length > 0 && (
                  <div>
                    <span className="text-slate-400 text-xs block font-medium mb-2">Chủ đề quan tâm</span>
                    <div className="flex flex-wrap gap-2">
                      {userApiData.profile.interests.map((interest, idx) => (
                        <span
                          key={interest.id || idx}
                          className="px-3 py-1 rounded-xl text-xs font-semibold bg-[#5B8267]/10 text-[#5B8267] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border border-[#5B8267]/20 dark:border-[#7da78c]/45"
                        >
                          {interest.content?.name || interest.content?.code || "Chủ đề"}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. Key Learning & Engagement KPI Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Metric 1: Videos Watched */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3.5">
                <div className="p-2.5 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] shrink-0">
                  <PlayCircle className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                    Video tương tác đã xem
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-xl font-black font-mono text-slate-900 dark:text-white">
                      {learningStats.videosWatched}
                    </span>
                    <span className="text-xs text-slate-500">video</span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      ({learningStats.totalHoursWatched}h)
                    </span>
                  </div>
                </div>
              </div>

              {/* Metric 2: SRS Cards Mastered */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3.5">
                <div className="p-2.5 rounded-xl bg-[#2E90D9]/10 text-[#2E90D9] shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                    Flashcard SRS đã thuộc
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-xl font-black font-mono text-slate-900 dark:text-white">
                      {learningStats.cardsMastered}
                    </span>
                    <span className="text-xs text-slate-500">từ</span>
                    <span className="text-[11px] text-[#5B8267] font-semibold font-mono">
                      {learningStats.srsAccuracyRate}% đúng
                    </span>
                  </div>
                </div>
              </div>

              {/* Metric 3: Current Streak */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3.5">
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                  <Flame className="w-5 h-5 fill-amber-500 text-amber-500" />
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                    Chuỗi học liên tục
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-xl font-black font-mono text-amber-600 dark:text-amber-400">
                      {learningStats.currentStreakDays}
                    </span>
                    <span className="text-xs text-slate-500">ngày liên tiếp ⭐</span>
                  </div>
                </div>
              </div>

              {/* Metric 4: AI Tutor Usage */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3.5">
                <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 shrink-0">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 block uppercase tracking-wider">
                    Lượt hỏi AI hôm nay
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-xl font-black font-mono text-slate-900 dark:text-white">
                      {learningStats.aiQueriesUsedToday}
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      / {learningStats.aiQueriesLimit === "unlimited" ? "Vô hạn" : learningStats.aiQueriesLimit}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Main Details Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column (8 cols): Quota & Activity Logs & Billing */}
              <div className="lg:col-span-8 space-y-6">
                {/* Quota & Usage Limits Overview */}
                <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80 mb-4">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#5B8267]" />
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Hạn mức sử dụng gói dịch vụ ({userDetail.tier.toUpperCase()})
                      </h3>
                    </div>
                    <span className="text-xs text-slate-400">Chu kỳ hàng tháng</span>
                  </div>

                  <div className="space-y-4">
                    {/* Progress 1: Video Bài Học */}
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          Video bài học tương tác / tháng
                        </span>
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                          {learningStats.monthlyVideosUsed} /{" "}
                          {learningStats.monthlyVideosLimit === "unlimited"
                            ? "Không giới hạn"
                            : `${learningStats.monthlyVideosLimit} video`}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#5B8267]"
                          style={{
                            width:
                              learningStats.monthlyVideosLimit === "unlimited"
                                ? "100%"
                                : `${Math.min(
                                  100,
                                  (learningStats.monthlyVideosUsed /
                                    (learningStats.monthlyVideosLimit as number)) *
                                  100
                                )}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Progress 2: Lượt hỏi Trợ lý AI */}
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          Lượt hỏi Trợ lý AI giải nghĩa ngữ cảnh / ngày
                        </span>
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                          {learningStats.aiQueriesUsedToday} /{" "}
                          {learningStats.aiQueriesLimit === "unlimited"
                            ? "Không giới hạn"
                            : `${learningStats.aiQueriesLimit} câu hỏi`}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#2E90D9]"
                          style={{
                            width:
                              learningStats.aiQueriesLimit === "unlimited"
                                ? "100%"
                                : `${Math.min(
                                  100,
                                  (learningStats.aiQueriesUsedToday /
                                    (learningStats.aiQueriesLimit as number)) *
                                  100
                                )}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Progress 3: Flashcard SRS */}
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          Bộ nhớ Flashcard SRS lưu trữ
                        </span>
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                          {learningStats.srsCardsCount} /{" "}
                          {learningStats.srsCardsLimit === "unlimited"
                            ? "Không giới hạn"
                            : `${learningStats.srsCardsLimit} thẻ`}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#E8A33D]"
                          style={{
                            width:
                              learningStats.srsCardsLimit === "unlimited"
                                ? "100%"
                                : `${Math.min(
                                  100,
                                  (learningStats.srsCardsCount /
                                    (learningStats.srsCardsLimit as number)) *
                                  100
                                )}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recent Activity Log */}
                <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80 mb-3.5">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#5B8267]" />
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Nhật ký hoạt động học tập gần đây
                      </h3>
                    </div>
                    <span className="text-xs text-slate-400">Ghi nhận thời gian thực</span>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {userDetail.recentActivities.map((act) => (
                      <div key={act.id} className="py-3 flex items-start gap-3">
                        <div className="mt-0.5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                          {act.type === "watch" && <PlayCircle className="w-4 h-4 text-[#5B8267]" />}
                          {act.type === "ai_query" && <Bot className="w-4 h-4 text-[#2E90D9]" />}
                          {act.type === "srs_review" && <Layers className="w-4 h-4 text-[#E8A33D]" />}
                          {act.type === "login" && <Monitor className="w-4 h-4 text-slate-500" />}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-800 dark:text-white">
                            {act.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {act.description}
                          </p>
                        </div>

                        <span className="text-[11px] text-slate-400 font-mono shrink-0">
                          {act.timestamp}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Billing & Order History */}
                <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80 mb-3.5">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#5B8267]" />
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Lịch sử thanh toán & đơn hàng
                      </h3>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {userDetail.billingHistory.map((bill) => (
                      <div key={bill.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <p className="font-bold text-slate-800 dark:text-white">{bill.planName}</p>
                          <p className="text-slate-400 text-[11px]">
                            Chu kỳ: {bill.billingCycle} • Ngày: {bill.date}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold font-mono text-[#5B8267] dark:text-[#b5dec0]">
                            {bill.formattedAmount}
                          </p>
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border dark:border-[#7da78c]/45">
                            Thành công
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column (4 cols): Device Info & Security Management */}
              <div className="lg:col-span-4 space-y-6">
                {/* Device & System Environment */}
                <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800/80 mb-3">
                    Thông tin kỹ thuật & Thiết bị
                  </h3>

                  <div className="space-y-3 text-xs">
                    <div className="flex items-start gap-2.5">
                      <Monitor className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-slate-400 block text-[11px]">Thiết bị & Trình duyệt</span>
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {userDetail.deviceInfo}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Globe className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-slate-400 block text-[11px]">Địa chỉ IP gần nhất</span>
                        <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                          {userDetail.lastLoginIp}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Calendar className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-slate-400 block text-[11px]">Thời điểm tạo tài khoản</span>
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {userDetail.createdAt}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick Management Actions */}
                <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800/80">
                    Thao tác quản trị viên
                  </h3>

                  <button
                    onClick={() => setIsModalOpen(true)}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Edit2 className="w-3.5 h-3.5 text-[#5B8267]" />
                      Đổi trạng thái tài khoản
                    </span>
                    <span className="text-[10px] text-slate-400">Modal</span>
                  </button>

                  <button
                    onClick={() => {
                      alert(`Đã gửi email khôi phục quyền truy cập cho ${userDetail.email}`);
                    }}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-[#2E90D9]" />
                      Gửi email thông báo
                    </span>
                    <span className="text-[10px] text-slate-400">System Mail</span>
                  </button>

                  <button
                    onClick={() => {
                      setUserOverride({
                        ...userDetail,
                        learningStats: {
                          ...userDetail.learningStats,
                          aiQueriesUsedToday: 0,
                        },
                      });
                      setToastMessage(`Đã làm mới lượt hỏi AI hôm nay cho ${userDetail.name}`);
                      setTimeout(() => setToastMessage(null), 3500);
                    }}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Bot className="w-3.5 h-3.5 text-purple-600" />
                      Làm mới lượt hỏi AI Tutor
                    </span>
                    <span className="text-[10px] text-[#5B8267] dark:text-[#b5dec0] font-bold">Reset</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        }
      />

      {/* Account Status Edit Modal */}
      <AccountStatusModal
        isOpen={isModalOpen}
        user={userDetail}
        onClose={() => setIsModalOpen(false)}
        onConfirm={handleSaveStatus}
      />
    </div>
  );
}
