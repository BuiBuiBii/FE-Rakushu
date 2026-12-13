import { API_BASE_URL, axiosClient, getAccessToken } from "./axios-client";
import {
  AdminConversationDtoPaginatedList,
  AdminConversationMessagesDto,
  AssistantReplyDto,
  GetAdminConversationMessagesParams,
  GetAdminConversationsParams,
  GetAssistantMessagesParams,
  MessageDto,
  SendAssistantMessageRequest,
  StreamAssistantDeltaEvent,
  StreamAssistantDoneEvent,
  StreamAssistantErrorEvent,
  StreamAssistantHandlers,
} from "@/types/assistant";

export const assistantApi = {
  /**
   * GET /api/assistant/admin/conversations
   * Admin
   * Lists learners' assistant conversations (newest activity first). Filter by learnerId and/or videoId.
   */
  getAdminConversations: async (
    params?: GetAdminConversationsParams
  ): Promise<AdminConversationDtoPaginatedList> => {
    const response = await axiosClient.get<AdminConversationDtoPaginatedList>(
      `/api/assistant/admin/conversations`,
      { params }
    );
    return response.data;
  },

  /**
   * GET /api/assistant/admin/conversations/{conversationId}/messages
   * Admin
   * Gets a conversation's messages (newest first, paged). Attachments include a presigned read url.
   */
  getAdminConversationMessages: async (
    conversationId: string,
    params?: GetAdminConversationMessagesParams
  ): Promise<AdminConversationMessagesDto> => {
    const response = await axiosClient.get<AdminConversationMessagesDto>(
      `/api/assistant/admin/conversations/${conversationId}/messages`,
      { params }
    );
    return response.data;
  },

  /**
   * GET /api/assistant/videos/{videoId}/messages
   * Learner
   * Gets the learner's conversation messages for a video (oldest first, newest page; use 'before' to page backwards).
   */
  getAssistantMessages: async (
    videoId: string,
    params?: GetAssistantMessagesParams
  ): Promise<MessageDto[]> => {
    const response = await axiosClient.get<MessageDto[]>(
      `/api/assistant/videos/${videoId}/messages`,
      { params }
    );
    return response.data;
  },

  /**
   * POST /api/assistant/videos/{videoId}/messages
   * Learner
   * Asks the AI assistant a question about a transcript segment, optionally with an uploaded image attachment (S3 file key).
   */
  sendAssistantMessage: async (
    videoId: string,
    data: SendAssistantMessageRequest
  ): Promise<AssistantReplyDto> => {
    const response = await axiosClient.post<AssistantReplyDto>(
      `/api/assistant/videos/${videoId}/messages`,
      data
    );
    return response.data;
  },

  /**
   * POST /api/assistant/videos/{videoId}/messages/stream
   * Learner
   * Asks the AI assistant and streams the answer as Server-Sent Events.
   * Events: user_message (MessageDto), delta ({text}), done ({message, references}), error ({code, message}).
   */
  streamAssistantMessage: async (
    videoId: string,
    data: SendAssistantMessageRequest,
    handlers?: StreamAssistantHandlers
  ): Promise<StreamAssistantDoneEvent | null> => {
    const token = getAccessToken();
    const response = await fetch(
      `${API_BASE_URL}/api/assistant/videos/${videoId}/messages/stream`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(data),
        signal: handlers?.signal,
      }
    );

    if (!response.ok) {
      let errorMsg = `Request failed with status ${response.status}`;
      let problem: Record<string, unknown> = { status: response.status };
      try {
        problem = (await response.json()) as Record<string, unknown>;
        errorMsg = String(
          problem?.detail || problem?.title || problem?.message || errorMsg
        );
      } catch {
        // ignore non-JSON error body
      }
      const error = new Error(String(errorMsg)) as Error & {
        response?: { status: number; data: Record<string, unknown> };
      };
      error.response = { status: response.status, data: problem };
      throw error;
    }

    if (!response.body) {
      return null;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let donePayload: StreamAssistantDoneEvent | null = null;

    const processEventBlock = (block: string) => {
      const lines = block.split(/\r?\n/);
      let eventName = "message";
      const dataLines: string[] = [];

      for (const line of lines) {
        if (!line || line.startsWith(":")) continue;
        if (line.startsWith("event:")) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trimStart());
        }
      }

      if (dataLines.length === 0) return;
      const rawData = dataLines.join("\n");
      let parsed: unknown = rawData;
      try {
        parsed = JSON.parse(rawData);
      } catch {
        // keep raw string if not JSON
      }

      if (eventName === "user_message") {
        handlers?.onUserMessage?.(parsed as MessageDto);
      } else if (eventName === "delta") {
        handlers?.onDelta?.(parsed as StreamAssistantDeltaEvent);
      } else if (eventName === "done") {
        donePayload = parsed as StreamAssistantDoneEvent;
        handlers?.onDone?.(donePayload);
      } else if (eventName === "error") {
        const errPayload = parsed as StreamAssistantErrorEvent;
        if (handlers?.onError) {
          handlers.onError(errPayload);
        } else {
          throw new Error(errPayload?.message || "Assistant stream error");
        }
      }
    };

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split(/\r?\n\r?\n/);
        buffer = parts.pop() || "";

        for (const part of parts) {
          if (part.trim()) {
            processEventBlock(part);
          }
        }
      }

      buffer += decoder.decode();
      if (buffer.trim()) {
        processEventBlock(buffer);
      }
    } finally {
      reader.releaseLock();
    }

    return donePayload;
  },
};
