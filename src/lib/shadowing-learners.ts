import { userApi } from "@/api";
import { UserLookupDto } from "@/types/user";

export interface LookedUpLearner {
  email: string;
  fullName?: string | null;
  avatarUrl?: string | null;
  jlptLevel?: string | null;
}

export async function lookupUserByEmail(
  email: string
): Promise<LookedUpLearner> {
  const trimmed = email.trim();
  const data: UserLookupDto = await userApi.getUserByEmail(trimmed);
  return {
    email: data.email?.trim() || trimmed,
    fullName: data.fullName?.trim() || null,
    avatarUrl: data.avatarUrl?.trim() || null,
    jlptLevel: data.jlptLevel?.trim() || null,
  };
}
