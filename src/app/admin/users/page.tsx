"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Users, CheckCircle2, UserPlus, ShieldCheck } from "lucide-react";
import { AdminUserAccount, AccountFilterState, AccountStatus, UserItemResponse, ApiUserStatus } from "@/types/admin";
import { INITIAL_ADMIN_ACCOUNTS, calculateAccountStats } from "@/services/admin-data";
import { adminApi } from "@/api";
import { AccountStatsCards } from "@/components/admin/account-stats-cards";
import { AccountStatusTable } from "@/components/admin/account-status-table";
import { AccountStatusModal } from "@/components/admin/account-status-modal";
import { CreateUserModal } from "@/components/admin/create-user-modal";
import { EditRoleModal } from "@/components/admin/edit-role-modal";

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
    avatarUrl: item.avatar,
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
    role: "all",
  });
  const [selectedUserForModal, setSelectedUserForModal] = useState<AdminUserAccount | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isEditRoleModalOpen, setIsEditRoleModalOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Nạp danh sách người dùng thực tế từ Backend API
  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const res = await adminApi.getUsers();
      if (res && Array.isArray(res.items)) {
        const mapped = res.items.map(mapApiUserToAccount);
        setAccounts(mapped);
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
  const handleSaveStatus = async (userId: string, newStatus: AccountStatus, reason?: string) => {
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
              statusReason: newStatus === "active" ? undefined : reason,
              statusUpdatedAt: new Date().toISOString().split("T")[0],
            };
          }
          return acc;
        })
      );

      const targetUser = accounts.find((a) => a.id === userId);
      const statusLabels: Record<AccountStatus, string> = {
        active: "Hoạt động (Active)",
        suspended: "Tạm khóa / Vô hiệu hóa (Inactive)",
        banned: "Đã khóa (Banned)",
      };
      const message = `Đã cập nhật trạng thái tài khoản "${targetUser?.name || userId}" thành "${statusLabels[newStatus]}"`;
      setToastMessage(message);
    } catch (err: any) {
      console.error("Lỗi cập nhật trạng thái người dùng:", err);
      const errMsg = err?.response?.data?.message || err?.message || "Không thể cập nhật trạng thái tài khoản.";
      setToastMessage(`Lỗi: ${errMsg}`);
    } finally {
      setTimeout(() => {
        setToastMessage(null);
      }, 4000);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-slate-900 text-white dark:bg-white dark:text-slate-900 rounded-2xl shadow-xl border border-slate-700/50 dark:border-slate-200 animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <p className="text-sm font-medium">{toastMessage}</p>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
              <Users className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Quản lý trạng thái tài khoản
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Theo dõi, kiểm tra và thay đổi trạng thái hoạt động của thành viên trên hệ thống Rakushu.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
          <button
            onClick={() => setIsEditRoleModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-semibold shadow-xs transition-all cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#5B8267] dark:text-emerald-400" />
            <span>Quản lý vai trò</span>
          </button>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#496B53] text-white text-sm font-semibold shadow-sm hover:shadow-md transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Thêm người dùng</span>
          </button>
        </div>
      </div>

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
          setToastMessage(msg);
          setTimeout(() => setToastMessage(null), 4000);
        }}
      />

      {/* Edit Role Modal */}
      <EditRoleModal
        isOpen={isEditRoleModalOpen}
        onClose={() => setIsEditRoleModalOpen(false)}
        onSuccess={(msg) => {
          fetchUsers();
          setToastMessage(msg);
          setTimeout(() => setToastMessage(null), 4000);
        }}
      />
    </div>
  );
}
