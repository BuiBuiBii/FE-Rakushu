import { axiosClient } from "./axios-client";
import { CreateProfileRequest, ProfileResponse } from "@/types/profile";

/**
 * Master Data ID mapping dictionary
 * Tách biệt hoàn toàn tầng Adapter với Giao diện người dùng:
 * Giao diện và Component chỉ làm việc với 'levelCode' ("N5"..."N1") và 'categoryCode' ("ENTERTAINMENT"...)
 * Adapter tự động bổ sung 'levelId' và 'contentCategoryId' tương ứng để gửi lên Backend.
 */
const LEVEL_ID_MAP: Record<string, string> = {
  N5: "20000000-0000-0000-0000-000000000101",
  N4: "20000000-0000-0000-0000-000000000102",
  N3: "20000000-0000-0000-0000-000000000103",
  N2: "20000000-0000-0000-0000-000000000104",
  N1: "20000000-0000-0000-0000-000000000105",
};

const CATEGORY_ID_MAP: Record<string, string> = {
  LEARNING: "50000000-0000-0000-0000-000000000001",
  learning: "50000000-0000-0000-0000-000000000001",
  ENTERTAINMENT: "50000000-0000-0000-0000-000000000002",
  entertainment: "50000000-0000-0000-0000-000000000002",
  BUSINESS_FINANCE: "50000000-0000-0000-0000-000000000003",
  "business-finance": "50000000-0000-0000-0000-000000000003",
  HEALTH_WELLNESS: "50000000-0000-0000-0000-000000000004",
  "health-wellness": "50000000-0000-0000-0000-000000000004",
  CULTURE_SOCIETY: "50000000-0000-0000-0000-000000000005",
  "culture-society": "50000000-0000-0000-0000-000000000005",
  SCIENCE_NATURE: "50000000-0000-0000-0000-000000000006",
  "science-nature": "50000000-0000-0000-0000-000000000006",
  TRAVEL: "50000000-0000-0000-0000-000000000701",
  travel: "50000000-0000-0000-0000-000000000701",
};

function formatProfilePayload(data: Partial<CreateProfileRequest>) {
  const levelCode = (data.levelCode as string) || "N5";
  const levelId = data.levelId || LEVEL_ID_MAP[levelCode] || "20000000-0000-0000-0000-000000000101";

  const interestsList =
    data.interests && data.interests.length > 0
      ? data.interests
      : [{ categoryCode: "ENTERTAINMENT", priority: 1 }];

  const mappedInterests = interestsList.map((item, idx) => {
    const code = item.categoryCode || "ENTERTAINMENT";
    const contentCategoryId =
      item.contentCategoryId || CATEGORY_ID_MAP[code] || "50000000-0000-0000-0000-000000000002";
    return {
      contentCategoryId,
      priority: item.priority || idx + 1,
    };
  });

  return {
    levelId,
    dailyLearningMinutes: Number(data.dailyLearningMinutes) || 20,
    sessionDurationMinutes: Number(data.sessionDurationMinutes) || 10,
    interests: mappedInterests,
    avatarKey:
      typeof data.avatarKey === "string" &&
      data.avatarKey.length <= 150 &&
      !data.avatarKey.startsWith("data:")
        ? data.avatarKey
        : "default_avatar",
  };
}

export const profileApi = {
  /**
   * 1. POST /api/profile
   * Learner: Tạo hồ sơ người học (sau khi đăng ký & xác thực email)
   */
  createProfile: async <T = ProfileResponse>(
    data: CreateProfileRequest
  ): Promise<T> => {
    const payload = formatProfilePayload(data);
    const response = await axiosClient.post<T>("/api/profile", payload);
    return response.data;
  },

  /**
   * 2. GET /api/profile
   * Authenticated User: Lấy thông tin hồ sơ của người dùng hiện tại
   */
  getProfile: async <T = ProfileResponse>(): Promise<T> => {
    const response = await axiosClient.get<T>("/api/profile");
    return response.data;
  },

  /**
   * 3. PUT /api/profile
   * Learner: Cập nhật thông tin hồ sơ
   */
  updateProfile: async <T = ProfileResponse>(
    data: Partial<CreateProfileRequest> | unknown
  ): Promise<T> => {
    const payload = formatProfilePayload(data as Partial<CreateProfileRequest>);
    const response = await axiosClient.put<T>("/api/profile", payload);
    return response.data;
  },
};
