"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Users, UserPlus, ShieldCheck } from "lucide-react";
import { showTopToast } from "@/lib/toast-helper";
import { AdminUserAccount, AccountFilterState, AccountStatus, UserItemResponse, ApiUserStatus } from "@/types/admin";
import { INITIAL_ADMIN_ACCOUNTS, calculateAccountStats } from "@/services/admin-data";
import { adminApi } from "@/api";
import { AccountStatsCards } from "@/components/admin/account-stats-cards";
import { AccountStatusTable } from "@/components/admin/account-status-table";
import { AccountStatusModal } from "@/components/admin/account-status-modal";
import { CreateUserModal } from "@/components/admin/create-user-modal";
import { EditRoleModal } from "@/components/admin/edit-role-modal";
import { AdminBreadcrumb } from "@/components/admin/admin-breadcrumb";
import { isUsableAvatarUrl } from "@/lib/avatar";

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

  const statusCode = item.status?.toLowerCase() || "active";
  let status: AccountStatus = "active";
  if (statusCode === "suspended" || statusCode === "locked" || statusCode === "inactive") {
    status = "suspended";
  } else if (statusCode === "banned") {
    status = "banned";
  }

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
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isEditRoleModalOpen, setIsEditRoleModalOpen] = useState<boolean>(false);

  // Nạp danh sách người dùng thực tế từ Backend API
  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const res = await adminApi.getUsers();
      if (res && Array.isArray(res.items)) {
        const mapped = res.items.map(mapApiUserToAccount);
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
    if (newStatus === "suspended") apiStatus = "Inactive";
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
      {/* Breadcrumb & Actions */}
      <AdminBreadcrumb
        items={[{ label: "Quản lý trạng thái tài khoản" }]}
        rightSlot={
          <>
            <button
              onClick={() => setIsEditRoleModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs sm:text-sm font-semibold shadow-xs transition-all cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0]" />
              <span>Quản lý vai trò</span>
            </button>

            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5B8267] hover:bg-[#496B53] text-white text-xs sm:text-sm font-semibold shadow-sm hover:shadow-md transition-all cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Thêm người dùng</span>
            </button>
          </>
        }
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

      {/* Create User Modal */}
      <CreateUserModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={(msg) => {
          fetchUsers();
          showTopToast(msg, "success");
        }}
      />

      {/* Edit Role Modal */}
      <EditRoleModal
        isOpen={isEditRoleModalOpen}
        onClose={() => setIsEditRoleModalOpen(false)}
        onSuccess={(msg) => {
          fetchUsers();
          showTopToast(msg, "success");
        }}
      />
    </div>
  );
}
