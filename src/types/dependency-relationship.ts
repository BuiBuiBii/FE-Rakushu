export interface DependencyRelationshipResponse {
    id: string;
    code: string | null;
    name: string | null;
    japaneseName: string | null;
    description: string | null;
}

export interface CreateDependencyRelationshipRequest {
    code: string | null;
    name: string | null;
    japaneseName: string | null;
    description: string | null;
}

export interface UpdateDependencyRelationshipRequest {
    name: string | null;
    japaneseName: string | null;
    description: string | null;
}