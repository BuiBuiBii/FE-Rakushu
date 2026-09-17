"use client";

import React, { useState, useMemo } from "react";
import { Users, CheckCircle2 } from "lucide-react";
import { AdminUserAccount, AccountFilterState, AccountStatus } from "@/types/admin";
import { INITIAL_ADMIN_ACCOUNTS, calculateAccountStats } from "@/services/admin-data";
import { AccountStatsCards } from "@/components/admin/account-stats-cards";
import { AccountStatusTable } from "@/components/admin/account-status-table";
import { AccountStatusModal } from "@/components/admin/account-status-modal";

export default function AdminAccountStatusPage() {
  const [accounts, setAccounts] = useState<AdminUserAccount[]>(INITIAL_ADMIN_ACCOUNTS);
  const [filterState, setFilterState] = useState<AccountFilterState>({
    search: "",
    status: "all",
    role: "all",
  });
  const [selectedUserForModal, setSelectedUserForModal] = useState<AdminUserAccount | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

  // Save new status
  const handleSaveStatus = (userId: string, newStatus: AccountStatus, reason?: string) => {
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
      active: "Hoạt động",
      suspended: "Tạm khóa",
      banned: "Đã khóa",
    };
    const message = `Đã cập nhật trạng thái tài khoản "${targetUser?.name || userId}" thành "${statusLabels[newStatus]}"`;
    setToastMessage(message);

    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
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

