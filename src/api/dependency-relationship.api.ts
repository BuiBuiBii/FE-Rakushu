import { axiosClient } from "./axios-client";
import {
    CreateDependencyRelationshipRequest,
    DependencyRelationshipResponse,
    UpdateDependencyRelationshipRequest,
} from "@/types/dependency-relationship";

export const dependencyRelationshipApi = {
    /**
     * GET /api/dependency-relationships (Curator)
     * Lấy danh sách quan hệ phụ thuộc
     */
    getAll: async (): Promise<DependencyRelationshipResponse[]> => {
        const response = await axiosClient.get<unknown>(
            "/api/dependency-relationships"
        );
        const data = response.data;
        if (Array.isArray(data)) return data as DependencyRelationshipResponse[];
        if (data && typeof data === "object") {
            if ("items" in data && Array.isArray((data as { items: unknown }).items)) {
                return (data as { items: DependencyRelationshipResponse[] }).items;
            }
            if ("data" in data && Array.isArray((data as { data: unknown }).data)) {
                return (data as { data: DependencyRelationshipResponse[] }).data;
            }
        }
        return [];
    },

    /**
     * GET /api/dependency-relationships/{id} (Curator)
     * Lấy quan hệ phụ thuộc theo ID
     */
    getById: async (id: string): Promise<DependencyRelationshipResponse> => {
        const response = await axiosClient.get<DependencyRelationshipResponse>(
            `/api/dependency-relationships/${id}`
        );
        return response.data;
    },

    /**
     * POST /api/dependency-relationships (Curator)
     * Tạo quan hệ phụ thuộc mới
     */
    create: async (
        data: CreateDependencyRelationshipRequest
    ): Promise<string> => {
        const response = await axiosClient.post<string>(
            "/api/dependency-relationships",
            data
        );
        return response.data;
    },

    /**
     * PUT /api/dependency-relationships/{id} (Curator)
     * Cập nhật quan hệ phụ thuộc
     */
    update: async (
        id: string,
        data: UpdateDependencyRelationshipRequest
    ): Promise<void> => {
        await axiosClient.put(`/api/dependency-relationships/${id}`, data);
    },

    /**
     * DELETE /api/dependency-relationships/{id} (Curator)
     * Xóa quan hệ phụ thuộc
     */
    delete: async (id: string): Promise<void> => {
        await axiosClient.delete(`/api/dependency-relationships/${id}`);
    },
};