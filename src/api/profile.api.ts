import { axiosClient } from "./axios-client";
import {
  CreateProfileRequest,
  ProfileResponse,
  ContentCategoryItem,
  ContentCategoriesResponse,
  ProficiencyLevelItem,
} from "@/types/profile";

// Cache & deduplication in-flight promises cho Master Data
let contentCategoriesCache: Promise<ContentCategoryItem[]> | null = null;
let proficiencyLevelsCache: Promise<ProficiencyLevelItem[]> | null = null;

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
    const payload = {
      levelId: data.levelId,
      dailyLearningMinutes: Number(data.dailyLearningMinutes) || 20,
      sessionDurationMinutes: Number(data.sessionDurationMinutes) || 10,
      interests: data.interests.map((item, idx) => ({
        contentCategoryId: item.contentCategoryId || (item as any).categoryCode || "",
        priority: item.priority || idx + 1,
      })),
      avatarKey:
        typeof data.avatarKey === "string" &&
        data.avatarKey.length <= 150 &&
        !data.avatarKey.startsWith("data:")
          ? data.avatarKey
          : "default_avatar",
    };
    const response = await axiosClient.post<T>("/api/profile", payload);
    return response.data;
  },

  /**
   * 4. GET /api/profile
   * Authenticated User: Lấy thông tin hồ sơ của người dùng hiện tại
   */
  getProfile: async <T = ProfileResponse>(): Promise<T> => {
    const response = await axiosClient.get<T>("/api/profile");
    return response.data;
  },

  /**
   * 5. PUT /api/profile
   * Learner: Cập nhật thông tin hồ sơ
   */
  updateProfile: async <T = ProfileResponse>(
    data: Partial<CreateProfileRequest> | unknown
  ): Promise<T> => {
    const d = data as Partial<CreateProfileRequest>;
    const payload = {
      levelId: d.levelId,
      dailyLearningMinutes: Number(d.dailyLearningMinutes) || 20,
      sessionDurationMinutes: Number(d.sessionDurationMinutes) || 10,
      interests: (d.interests || []).map((item, idx) => ({
        contentCategoryId: item.contentCategoryId || (item as any).categoryCode || "",
        priority: item.priority || idx + 1,
      })),
      avatarKey:
        typeof d.avatarKey === "string" &&
        d.avatarKey.length <= 150 &&
        !d.avatarKey.startsWith("data:")
          ? d.avatarKey
          : "default_avatar",
    };
    const response = await axiosClient.put<T>("/api/profile", payload);
    return response.data;
  },
};
