export interface ProficiencyLevelResponse {
  id: string;
  code: string | null;
  name: string | null;
  japaneseName: string | null;
  description: string | null;
  sortOrder?: number | null;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type ProficiencyLevelDto = ProficiencyLevelResponse;

export interface CreateProficiencyLevelRequest {
  code: string | null;
  name: string | null;
  japaneseName?: string | null;
  description?: string | null;
  sortOrder?: number | null;
  isActive?: boolean;
}

export interface UpdateProficiencyLevelRequest {
  name: string | null;
  japaneseName?: string | null;
  description?: string | null;
  sortOrder?: number | null;
  isActive?: boolean;
}
