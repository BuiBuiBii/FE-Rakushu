import { axiosClient } from "./axios-client";
import {
  CreateProfileRequest,
  ProfileResponse,
  ContentCategoryItem,
  ContentCategoriesResponse,
  ProficiencyLevelItem,
} from "@/types/profile";

// Cache & deduplication in-flight promises cho Master Data & Profile
let contentCategoriesCache: Promise<ContentCategoryItem[]> | null = null;
let proficiencyLevelsCache: Promise<ProficiencyLevelItem[]> | null = null;
let getProfilePromise: Promise<any> | null = null;
let cachedProfileData: { data: any; timestamp: number } | null = null;
const PROFILE_CACHE_TTL_MS = 3000;

export const profileApi = {
  /**
   * 1. GET /api/content-categories
   * Lấy danh sách thể loại nội dung học tập (Master Data, Allow Anonymous)
   * Tự động chống trùng lặp request (request deduplication & cache)
   */
  getContentCategories: async (forceRefresh = false): Promise<ContentCategoryItem[]> => {
    if (!contentCategoriesCache || forceRefresh) {
      contentCategoriesCache = (async () => {
        try {
          const response = await axiosClient.get<ContentCategoriesResponse | ContentCategoryItem[]>(
            "/api/content-categories"
          );
          const data = response.data;
          if (Array.isArray(data)) return data;
          if (data && Array.isArray((data as ContentCategoriesResponse).items)) {
            return (data as ContentCategoriesResponse).items;
          }
          return [];
        } catch (err) {
          contentCategoriesCache = null;
          throw err;
        }
      })();
    }
    return contentCategoriesCache;
  },

  /**
   * 2. GET /api/proficiency-levels
   * Lấy danh sách trình độ tiếng Nhật (Master Data, Allow Anonymous)
   * Tự động chống trùng lặp request (request deduplication & cache)
   */
  getProficiencyLevels: async (forceRefresh = false): Promise<ProficiencyLevelItem[]> => {
    if (!proficiencyLevelsCache || forceRefresh) {
      proficiencyLevelsCache = (async () => {
        try {
          const response = await axiosClient.get<ProficiencyLevelItem[] | { items: ProficiencyLevelItem[] }>(
            "/api/proficiency-levels"
          );
          const data = response.data;
          if (Array.isArray(data)) return data;
          if (data && Array.isArray((data as { items: ProficiencyLevelItem[] }).items)) {
            return (data as { items: ProficiencyLevelItem[] }).items;
          }
          return [];
        } catch (err) {
          proficiencyLevelsCache = null;
          throw err;
        }
      })();
    }
    return proficiencyLevelsCache;
  },

  /**
   * 3. POST /api/profile
   * Learner: Tạo hồ sơ người học (sau khi đăng ký & xác thực email)
   */
  createProfile: async <T = ProfileResponse>(
    data: CreateProfileRequest
  ): Promise<T> => {
    let categories: ContentCategoryItem[] = [];
    let levels: ProficiencyLevelItem[] = [];
    try {
      [categories, levels] = await Promise.all([
        profileApi.getContentCategories(),
        profileApi.getProficiencyLevels(),
      ]);
    } catch {
      // ignore
    }

    let levelId = data.levelId;
    if (!levelId && (data.levelCode || (data as any).currentLevel)) {
      const code = data.levelCode || (data as any).currentLevel;
      const matched = levels.find((l) => l.code.toUpperCase() === String(code).toUpperCase());
      if (matched) levelId = matched.id;
    }

    const resolvedInterests = (data.interests || []).map((item: any, idx: number) => {
      const raw = item.contentCategoryId || item.categoryCode || item.code || item.id || "";
      const matchedCat = categories.find(
        (c) =>
          c.id.toLowerCase() === String(raw).toLowerCase() ||
          c.code.toLowerCase() === String(raw).toLowerCase() ||
          (c.slug && c.slug.toLowerCase() === String(raw).toLowerCase())
      );
      return {
        contentCategoryId: matchedCat ? matchedCat.id : raw,
        priority: item.priority || idx + 1,
      };
    });

    const payload = {
      levelId,
      dailyLearningMinutes: Number(data.dailyLearningMinutes) || 20,
      sessionDurationMinutes: Number(data.sessionDurationMinutes) || 10,
      interests: resolvedInterests,
      avatarKey:
        typeof data.avatarKey === "string" &&
        data.avatarKey.trim() !== "" &&
        !data.avatarKey.startsWith("data:")
          ? data.avatarKey
          : "default_avatar",
    };
    profileApi.clearProfileCache();
    const response = await axiosClient.post<T>("/api/profile", payload);
    return response.data;
  },

  /**
   * 4. GET /api/profile
   * Authenticated User: Lấy thông tin hồ sơ của người dùng hiện tại
   * Tự động chống trùng lặp request khi nhiều component cùng gọi đồng thời (Deduplication)
   */
  getProfile: async <T = ProfileResponse>(forceRefresh = false): Promise<T> => {
    const now = Date.now();
    if (!forceRefresh && cachedProfileData && now - cachedProfileData.timestamp < PROFILE_CACHE_TTL_MS) {
      return cachedProfileData.data as T;
    }

    if (!forceRefresh && getProfilePromise) {
      return getProfilePromise as Promise<T>;
    }

    getProfilePromise = (async () => {
      try {
        const response = await axiosClient.get<T>("/api/profile");
        cachedProfileData = { data: response.data, timestamp: Date.now() };
        return response.data;
      } finally {
        getProfilePromise = null;
      }
    })();

    return getProfilePromise;
  },

  clearProfileCache: () => {
    cachedProfileData = null;
    getProfilePromise = null;
  },

  /**
   * 5. PUT /api/profile
   * Learner: Cập nhật thông tin hồ sơ
   */
  updateProfile: async <T = ProfileResponse>(
    data: Partial<CreateProfileRequest> | unknown
  ): Promise<T> => {
    let categories: ContentCategoryItem[] = [];
    let levels: ProficiencyLevelItem[] = [];
    try {
      [categories, levels] = await Promise.all([
        profileApi.getContentCategories(),
        profileApi.getProficiencyLevels(),
      ]);
    } catch {
      // ignore
    }

    const d = data as Partial<CreateProfileRequest> & { levelCode?: string; currentLevel?: string };

    let levelId = d.levelId;
    if (!levelId && (d.levelCode || d.currentLevel)) {
      const code = d.levelCode || d.currentLevel;
      const matched = levels.find((l) => l.code.toUpperCase() === String(code).toUpperCase());
      if (matched) levelId = matched.id;
    }

    const resolvedInterests = (d.interests || []).map((item: any, idx: number) => {
      const raw = item.contentCategoryId || item.categoryCode || item.code || item.id || "";
      const matchedCat = categories.find(
        (c) =>
          c.id.toLowerCase() === String(raw).toLowerCase() ||
          c.code.toLowerCase() === String(raw).toLowerCase() ||
          (c.slug && c.slug.toLowerCase() === String(raw).toLowerCase())
      );
      return {
        contentCategoryId: matchedCat ? matchedCat.id : raw,
        priority: item.priority || idx + 1,
      };
    });

    const payload: any = {
      dailyLearningMinutes: Number(d.dailyLearningMinutes) || 20,
      sessionDurationMinutes: Number(d.sessionDurationMinutes) || 10,
      interests: resolvedInterests,
      avatarKey:
        typeof d.avatarKey === "string" &&
        d.avatarKey.trim() !== "" &&
        !d.avatarKey.startsWith("data:")
          ? d.avatarKey
          : "default_avatar",
    };

    if (levelId) {
      payload.levelId = levelId;
    }

    profileApi.clearProfileCache();
    const response = await axiosClient.put<T>("/api/profile", payload);
    return response.data;
  },
};
