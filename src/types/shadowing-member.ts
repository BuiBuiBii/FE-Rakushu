export type ShadowingMemberJoinType =
  | "Host"
  | "Invitation"
  | "Direct"
  | string;

export interface ShadowingSessionMemberDto {
  id: string;
  memberId: string;
  roleId?: string | null;
  joinType?: ShadowingMemberJoinType | null;
  isHost: boolean;
  joinedAt: string;
  user?: any;
  role?: any;
}

export interface ChooseRoleRequestDto {
  roleId: string;
}


