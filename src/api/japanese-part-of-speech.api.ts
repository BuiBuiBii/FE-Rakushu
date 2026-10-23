import { axiosClient } from "./axios-client";
import {
    CreateJapanesePartOfSpeechRequest,
    JapanesePartOfSpeechResponse,
    UpdateJapanesePartOfSpeechRequest,
} from "@/types/japanese-part-of-speech";

export const japanesePartOfSpeechApi = {
    /**
     * GET /api/japanese-parts-of-speech (Curator)
     * Lấy danh sách từ loại tiếng Nhật
     */
    getAll: async (): Promise<JapanesePartOfSpeechResponse[]> => {
        const response = await axiosClient.get<unknown>(
            "/api/japanese-parts-of-speech"
        );
        const data = response.data;
        if (Array.isArray(data)) return data as JapanesePartOfSpeechResponse[];
        if (data && typeof data === "object") {
            if ("items" in data && Array.isArray((data as { items: unknown }).items)) {
                return (data as { items: JapanesePartOfSpeechResponse[] }).items;
            }
            if ("data" in data && Array.isArray((data as { data: unknown }).data)) {
                return (data as { data: JapanesePartOfSpeechResponse[] }).data;
            }
        }
        return [];
    },

    /**
     * GET /api/japanese-parts-of-speech/{id} (Curator)
     * Lấy từ loại tiếng Nhật theo ID
     */
    getById: async (id: string): Promise<JapanesePartOfSpeechResponse> => {
        const response = await axiosClient.get<JapanesePartOfSpeechResponse>(
            `/api/japanese-parts-of-speech/${id}`
        );
        return response.data;
    },

    /**
     * POST /api/japanese-parts-of-speech (Curator)
     * Tạo từ loại tiếng Nhật
     */
    create: async (
        data: CreateJapanesePartOfSpeechRequest
    ): Promise<string> => {
        const response = await axiosClient.post<string>(
            "/api/japanese-parts-of-speech",
            data
        );
        return response.data;
    },

    /**
     * PUT /api/japanese-parts-of-speech/{id} (Curator)
     * Cập nhật từ loại tiếng Nhật
     */
    update: async (
        id: string,
        data: UpdateJapanesePartOfSpeechRequest
    ): Promise<void> => {
        await axiosClient.put(`/api/japanese-parts-of-speech/${id}`, data);
    },

    /**
     * DELETE /api/japanese-parts-of-speech/{id} (Curator)
     * Xóa từ loại tiếng Nhật
     */
    delete: async (id: string): Promise<void> => {
        await axiosClient.delete(`/api/japanese-parts-of-speech/${id}`);
    },
};