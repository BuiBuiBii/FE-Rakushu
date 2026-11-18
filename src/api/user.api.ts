import { axiosClient } from "./axios-client";
import { UserLookupDto } from "@/types/user";

export const userApi = {
  /**
   * GET /api/users/by-email
   * Learner
   * Gets an Active user by email: name, email, avatar (presigned read URL) and JLPT level.
   */
  getUserByEmail: async (email: string): Promise<UserLookupDto> => {
    const response = await axiosClient.get<UserLookupDto>(
      "/api/users/by-email",
      { params: { email: email.trim() } }
    );
    return response.data;
  },
};
