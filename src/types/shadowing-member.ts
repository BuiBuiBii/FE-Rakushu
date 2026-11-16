export type ShadowingMemberJoinType =
  | "Host"
  | "Invitation"
  | "Direct"
  | string;

export interface ShadowingSessionMemberDto {
  id: string;
  memberId: string;
  roleId?: string | null;
  joinType?: ShadowingMemberJoinType | string | null;
  isHost: boolean;
  joinedAt: string;
}


export interface ChooseRoleRequestDto {
  roleId: string;
}

export interface SwapRolesRequestDto {
  firstMemberId: string;
  secondMemberId: string;
}


