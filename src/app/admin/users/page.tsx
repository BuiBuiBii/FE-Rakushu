"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Users } from "lucide-react";
import { showTopToast } from "@/lib/toast-helper";
import { AdminUserAccount, AccountFilterState, AccountStatus, UserItemResponse, ApiUserStatus } from "@/types/admin";
import { INITIAL_ADMIN_ACCOUNTS, calculateAccountStats, mapApiUserStatus } from "@/services/admin-data";
import { adminApi } from "@/api";
import { AccountStatsCards } from "@/components/admin/account-stats-cards";
import { AccountStatusTable } from "@/components/admin/account-status-table";
import { AccountStatusModal } from "@/components/admin/account-status-modal";
import { AdminBreadcrumb } from "@/components/admin/admin-breadcrumb";
import { isUsableAvatarUrl } from "@/lib/avatar";
import {
  fetchAllSubscriptions,
  findActiveSubscriptionsForUser,
} from "@/components/admin/user-subscription-helpers";

const pickUsableAvatarUrl = (
  ...candidates: Array<string | null | undefined>
): string | undefined => {
  for (const cand of candidates) {
    if (typeof cand === "string" && isUsableAvatarUrl(cand, false)) {
      return cand.trim();
    }
  }
  return undefined;
};

const mapApiUserToAccount = (item: UserItemResponse): AdminUserAccount => {
  const roleCode = item.role?.code?.toLowerCase() || item.role?.name?.toLowerCase() || "";
  let role: "learner" | "curator" | "admin" = "learner";
  if (roleCode.includes("admin")) role = "admin";
  else if (roleCode.includes("curator")) role = "curator";

  const status = mapApiUserStatus(item.status, item as any);

  return {
    id: item.id,
    name: item.fullName || "Người dùng",
    email: item.email,
    role,
    status,
    tier: "free",
    avatarUrl: pickUsableAvatarUrl(
      item.avatar,
      (item as any).avatarUrl,
      (item as any).profile?.avatar,
      (item as any).profile?.avatarUrl
    ),
    createdAt: item.createdAt ? new Date(item.createdAt).toISOString().split("T")[0] : "2024-01-01",
    lastActiveAt: item.updatedAt ? "Gần đây" : "Chưa có",
  };
};

export default function AdminAccountStatusPage() {
  const [accounts, setAccounts] = useState<AdminUserAccount[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [filterState, setFilterState] = useState<AccountFilterState>({
    search: "",
    status: "all",
    role: "learner",
  });
  const [selectedUserForModal, setSelectedUserForModal] = useState<AdminUserAccount | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  // Nạp danh sách người dùng và gói đăng ký thực tế từ Backend API
  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const [res, allSubscriptions] = await Promise.all([
        adminApi.getUsers(),
        fetchAllSubscriptions().catch((subErr) => {
          console.warn("Không thể tải danh sách gói đăng ký cho bảng tài khoản:", subErr);
          return [];
        }),
      ]);
      if (res && Array.isArray(res.items)) {
        const mapped = res.items.map((item) => {
          const base = mapApiUserToAccount(item);
          const activeSubs = findActiveSubscriptionsForUser(
            allSubscriptions,
            base.id,
            base.email
          );
          const activePlanNames = activeSubs
            .map((sub) => (sub.plan?.name || sub.plan?.code || "").trim())
            .filter(Boolean);
          return {
            ...base,
            activePlanNames,
          };
        });
        setAccounts(mapped);

        // Nếu API danh sách chưa trả về avatar, lấy bổ sung từ profile chi tiết của từng tài khoản
        const missingAvatars = mapped.filter((acc) => !acc.avatarUrl);
        if (missingAvatars.length > 0) {
          const avatarMap = new Map<string, string>();
          const chunkSize = 8;
          for (let i = 0; i < missingAvatars.length; i += chunkSize) {
            const chunk = missingAvatars.slice(i, i + chunkSize);
            const results = await Promise.allSettled(
              chunk.map((u) => adminApi.getUserById(u.id))
            );
            results.forEach((r, idx) => {
              if (r.status !== "fulfilled" || !r.value) return;
              const d = r.value as any;
              const resolved = pickUsableAvatarUrl(
                d.profile?.avatar,
                d.profile?.avatarUrl,
                d.avatar,
                d.avatarUrl
              );
              if (resolved) {
                avatarMap.set(chunk[idx].id, resolved);
              }
            });
          }
          if (avatarMap.size > 0) {
            setAccounts((prev) =>
              prev.map((acc) =>
                avatarMap.has(acc.id)
                  ? { ...acc, avatarUrl: avatarMap.get(acc.id) }
                  : acc
              )
            );
          }
        }
      } else {
        setAccounts([]);
      }
    } catch (err) {
      console.error("Lỗi khi tải danh sách người dùng từ API:", err);
      setAccounts([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Compute live stats
  const stats = useMemo(() => calculateAccountStats(accounts), [accounts]);

  // Handle filter changes
  const handleFilterChange = (newFilters: Partial<AccountFilterState>) => {
    setFilterState((prev) => ({ ...prev, ...newFilters }));
  };

  // Open modal
  const handleOpenStatusModal = (user: AdminUserAccount) => {
    setSelectedUserForModal(user);
    setIsModalOpen(true);
  };

  // Save new status via API
  const handleSaveStatus = async (userId: string, newStatus: AccountStatus) => {
    const targetUser = accounts.find((a) => a.id === userId);
    if (targetUser?.status === "banned" && newStatus === "active") {
      showTopToast("Tài khoản này đã bị cấm, không thể đổi trạng thái", "error");
      return;
    }

    let apiStatus: ApiUserStatus = "Active";
    if (newStatus === "unverified") apiStatus = "Unverified";
    else if (newStatus === "suspended") apiStatus = "Inactive";
    else if (newStatus === "banned") apiStatus = "Banned";

    try {
      await adminApi.updateUserStatus(userId, { status: apiStatus });

      setAccounts((prev) =>
        prev.map((acc) => {
          if (acc.id === userId) {
            return {
              ...acc,
              status: newStatus,
              statusReason: undefined,
              statusUpdatedAt: new Date().toISOString().split("T")[0],
            };
          }
          return acc;
        })
      );

      const statusLabels: Record<AccountStatus, string> = {
        active: "Hoạt động",
        unverified: "Chưa xác thực",
        suspended: "Tạm khóa",
        banned: "Đã khóa",
      };
      const message = `Đã cập nhật trạng thái tài khoản "${targetUser?.name || userId}" thành "${statusLabels[newStatus]}"`;
      showTopToast(message, "success");
    } catch (err: any) {
      console.error("Lỗi cập nhật trạng thái người dùng:", err);
      const errMsg = err?.response?.data?.message || err?.message || "Không thể cập nhật trạng thái tài khoản.";
      if (targetUser?.status === "banned" || errMsg.toLowerCase().includes("ban")) {
        showTopToast("Tài khoản này đã bị cấm, không thể đổi trạng thái", "error");
      } else {
        showTopToast(`Lỗi: ${errMsg}`, "error");
      }
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Breadcrumb */}
      <AdminBreadcrumb
        items={[{ label: "Quản lý trạng thái tài khoản" }]}
      />

      {/* 4 Stats Cards */}
      <AccountStatsCards
        stats={stats}
        selectedFilter={filterState.status}
        onFilterChange={(newStatus) => handleFilterChange({ status: newStatus })}
      />

      {/* Account Table & Controls */}
      <AccountStatusTable
        accounts={accounts}
        filterState={filterState}
        isLoading={isLoading}
        onFilterChange={handleFilterChange}
        onSelectUserForStatusChange={handleOpenStatusModal}
      />

      {/* Status Edit Modal */}
      <AccountStatusModal
        isOpen={isModalOpen}
        user={selectedUserForModal}
        onClose={() => setIsModalOpen(false)}
        onConfirm={handleSaveStatus}
      />
    </div>
  );
}
