export interface AttachmentDto {
  url?: string | null;
  contentType?: string | null;
  fileSize: number;
  timestamp: string;
}

export interface MessageDto {
  id: string;
  transcriptSegmentId: string;
  learningUnitId?: string | null;
  role?: string | null;
  content?: string | null;
  status?: string | null;
  errorMessage?: string | null;
  createdAt: string;
  completedAt?: string | null;
  attachment?: AttachmentDto;
}

export interface GetAssistantMessagesParams {
  before?: string;
  limit?: number;
}

export interface AdminConversationDto {
  id: string;
  learnerId: string;
  learnerName?: string | null;
  learnerEmail?: string | null;
  videoId: string;
  videoTitle?: string | null;
  title?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminConversationDtoPaginatedList {
  items?: AdminConversationDto[] | null;
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface GetAdminConversationsParams {
  learnerId?: string;
  videoId?: string;
  pageNumber?: number;
  pageSize?: number;
}

export interface MessageDtoPaginatedList {
  items?: MessageDto[] | null;
  pageNumber: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface AdminConversationMessagesDto {
  conversation: AdminConversationDto;
  messages: MessageDtoPaginatedList;
}

export interface GetAdminConversationMessagesParams {
  pageNumber?: number;
  pageSize?: number;
}

export interface AttachmentInput {
  fileKey?: string | null;
  contentType?: string | null;
  fileSize?: number;
  timestamp?: string | null;
}

export interface SendAssistantMessageRequest {
  transcriptSegmentId: string;
  content?: string | null;
  attachment?: AttachmentInput;
  learningUnitId?: string | null;
}

export interface ReferenceDto {
  type?: string | null;
  id?: string | null;
  reason?: string | null;
}

export interface AssistantReplyDto {
  userMessage: MessageDto;
  assistantMessage: MessageDto;
  references?: ReferenceDto[] | null;
}

export interface StreamAssistantDeltaEvent {
  text: string;
}

export interface StreamAssistantDoneEvent {
  message: MessageDto;
  references?: ReferenceDto[] | null;
}

export interface StreamAssistantErrorEvent {
  code?: string | null;
  message?: string | null;
}

export interface StreamAssistantHandlers {
  onUserMessage?: (message: MessageDto) => void;
  onDelta?: (data: StreamAssistantDeltaEvent) => void;
  onDone?: (data: StreamAssistantDoneEvent) => void;
  onError?: (data: StreamAssistantErrorEvent) => void;
  signal?: AbortSignal;
}
