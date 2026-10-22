import { axiosClient } from "./axios-client";
import {
    CreateProficiencyLevelRequest,
    ProficiencyLevelResponse,
    UpdateProficiencyLevelRequest,
} from "@/types/proficiency-level";

export const proficiencyLevelApi = {
    /**
     * GET /api/proficiency-levels (Allow Anonymous)
     * Lấy danh sách cấp độ năng lực ngôn ngữ
     */
    getAll: async (): Promise<ProficiencyLevelResponse[]> => {
        const response = await axiosClient.get<unknown>("/api/proficiency-levels");
        const data = response.data;

        if (Array.isArray(data)) return data as ProficiencyLevelResponse[];

        if (data && typeof data === "object") {
            if ("items" in data && Array.isArray((data as { items: unknown }).items)) {
                return (data as { items: ProficiencyLevelResponse[] }).items;
            }
            if ("data" in data && Array.isArray((data as { data: unknown }).data)) {
                return (data as { data: ProficiencyLevelResponse[] }).data;
            }
            if ("id" in data) {
                return [data as ProficiencyLevelResponse];
            }
        }

        return [];
    },
    getById: async (id: string): Promise<ProficiencyLevelResponse> => {
        const response = await axiosClient.get<ProficiencyLevelResponse>(
            `/api/proficiency-levels/${id}`
        );
        return response.data;
    },

    update: async (
        id: string,
        data: UpdateProficiencyLevelRequest
    ): Promise<ProficiencyLevelResponse> => {
        const response = await axiosClient.put<ProficiencyLevelResponse>(
            `/api/proficiency-levels/${id}`,
            data
        );
        return response.data;
    },
    delete: async (id: string): Promise<void> => {
        await axiosClient.delete(`/api/proficiency-levels/${id}`);
    },
    create: async (data?: CreateProficiencyLevelRequest): Promise<string> => {
        const response = await axiosClient.post<string>(
            "/api/proficiency-levels",
            data
        );
        return response.data;
    },
};