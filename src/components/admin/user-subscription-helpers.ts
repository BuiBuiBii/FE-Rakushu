import { subscriptionApi } from "@/api/subscription.api";
import { SubscriptionItem } from "@/types/subscription-api";
import { isSameId } from "@/components/shadowing/room/room-utils";

/**
 * Tải toàn bộ danh sách gói đăng ký (Subscription) của một người dùng theo userId hoặc email.
 */
export async function fetchUserSubscriptions(
  userId: string,
  userEmail?: string | null
): Promise<SubscriptionItem[]> {
  if (!userId) return [];

  const subMap = new Map<string, SubscriptionItem>();
  const normalizedEmail = (userEmail || "").trim().toLowerCase();

  const matchesUser = (sub: SubscriptionItem) =>
    isSameId(sub.user?.id, userId) ||
    (Boolean(normalizedEmail) &&
      sub.user?.email?.toLowerCase() === normalizedEmail);

  // 1. Tìm nhanh theo email của user trước (nếu có)
  if (normalizedEmail) {
    let page = 1;
    while (page <= 4) {
      const res = await subscriptionApi.getAllSubscriptions({
        pageNumber: page,
        pageSize: 50,
        search: userEmail || undefined,
      });
      const items = Array.isArray(res?.items) ? res.items : [];
      items.filter(matchesUser).forEach((s) => {
        if (s?.id) subMap.set(s.id, s);
      });
      if (!res?.hasNextPage || items.length === 0) break;
      page += 1;
    }
  }

  // 2. Fallback quét danh sách tổng nếu tìm theo email chưa trả kết quả
  if (subMap.size === 0) {
    let page = 1;
    while (page <= 5) {
      const res = await subscriptionApi.getAllSubscriptions({
        pageNumber: page,
        pageSize: 50,
      });
      const items = Array.isArray(res?.items) ? res.items : [];
      items.filter(matchesUser).forEach((s) => {
        if (s?.id) subMap.set(s.id, s);
      });
      if (!res?.hasNextPage || items.length === 0) break;
      page += 1;
    }
  }

  return Array.from(subMap.values()).sort((a, b) => {
    const ta = new Date(a.startAt || a.payment?.createdAt || 0).getTime();
    const tb = new Date(b.startAt || b.payment?.createdAt || 0).getTime();
    return tb - ta;
  });
}

/**
 * Lọc các gói đăng ký đang có trạng thái Active (ưu tiên mới nhất, bỏ trùng lặp plan).
 */
export function getActiveUserSubscriptions(
  subscriptions: SubscriptionItem[]
): SubscriptionItem[] {
  const seenPlanKeys = new Set<string>();
  const activeList: SubscriptionItem[] = [];

  for (const sub of subscriptions) {
    if (String(sub.status || "").toLowerCase().trim() !== "active") continue;
    const planKey = (
      sub.plan?.id ||
      sub.plan?.code ||
      sub.plan?.name ||
      sub.id
    ).toLowerCase();
    if (seenPlanKeys.has(planKey)) continue;
    seenPlanKeys.add(planKey);
    activeList.push(sub);
  }

  return activeList;
}

/**
 * Tải toàn bộ danh sách gói đăng ký (Subscription) trên hệ thống cho trang quản lý Admin.
 */
export async function fetchAllSubscriptions(): Promise<SubscriptionItem[]> {
  const subMap = new Map<string, SubscriptionItem>();
  let page = 1;

  while (page <= 10) {
    const res = await subscriptionApi.getAllSubscriptions({
      pageNumber: page,
      pageSize: 100,
    });
    const items = Array.isArray(res?.items) ? res.items : [];
    items.forEach((s) => {
      if (s?.id) subMap.set(s.id, s);
    });
    if (!res?.hasNextPage || items.length === 0) break;
    page += 1;
  }

  return Array.from(subMap.values()).sort((a, b) => {
    const ta = new Date(a.startAt || a.payment?.createdAt || 0).getTime();
    const tb = new Date(b.startAt || b.payment?.createdAt || 0).getTime();
    return tb - ta;
  });
}

/**
 * Tìm danh sách gói đăng ký đang hoạt động của một người dùng từ danh sách tổng.
 */
export function findActiveSubscriptionsForUser(
  allSubscriptions: SubscriptionItem[],
  userId: string,
  userEmail?: string | null
): SubscriptionItem[] {
  const normalizedEmail = (userEmail || "").trim().toLowerCase();
  const userSubs = allSubscriptions.filter(
    (sub) =>
      isSameId(sub.user?.id, userId) ||
      (Boolean(normalizedEmail) &&
        sub.user?.email?.trim().toLowerCase() === normalizedEmail)
  );
  return getActiveUserSubscriptions(userSubs);
}
