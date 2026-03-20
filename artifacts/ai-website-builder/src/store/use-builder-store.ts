import { create } from "zustand";
import type { ChatMessage } from "../types";

interface BuilderState {
  activeProjectId: number | null;
  setActiveProject: (id: number | null) => void;

  openFileIds: number[];
  activeFileId: number | null;
  openFile: (id: number) => void;
  closeFile: (id: number) => void;
  setActiveFile: (id: number) => void;

  previewRefreshKey: number;
  refreshPreview: () => void;

  chatMessages: ChatMessage[];
  addChatMessage: (msg: ChatMessage) => void;
  updateLastMessage: (content: string, isStreaming?: boolean) => void;
  setLastMessageFiles: (files: string[]) => void;
  clearChat: () => void;
}

export const useBuilderStore = create<BuilderState>((set) => ({
  activeProjectId: null,
  setActiveProject: (id) =>
    set({ activeProjectId: id, openFileIds: [], activeFileId: null }),

  openFileIds: [],
  activeFileId: null,

  openFile: (id) =>
    set((state) => {
      const isOpen = state.openFileIds.includes(id);
      return {
        openFileIds: isOpen ? state.openFileIds : [...state.openFileIds, id],
        activeFileId: id,
      };
    }),

  closeFile: (id) =>
    set((state) => {
      const newOpenFiles = state.openFileIds.filter((fid) => fid !== id);
      return {
        openFileIds: newOpenFiles,
        activeFileId:
          state.activeFileId === id
            ? newOpenFiles.length > 0
              ? newOpenFiles[newOpenFiles.length - 1]
              : null
            : state.activeFileId,
      };
    }),

  setActiveFile: (id) => set({ activeFileId: id }),

  previewRefreshKey: 0,
  refreshPreview: () =>
    set((state) => ({ previewRefreshKey: state.previewRefreshKey + 1 })),

  chatMessages: [],
  addChatMessage: (msg) =>
    set((state) => ({ chatMessages: [...state.chatMessages, msg] })),

  updateLastMessage: (content, isStreaming = false) =>
    set((state) => {
      if (state.chatMessages.length === 0) return state;
      const newMessages = [...state.chatMessages];
      const last = newMessages[newMessages.length - 1];
      if (last.role === "assistant") {
        newMessages[newMessages.length - 1] = {
          ...last,
          content: last.content + content,
          isStreaming,
        };
      }
      return { chatMessages: newMessages };
    }),

  setLastMessageFiles: (files) =>
    set((state) => {
      if (state.chatMessages.length === 0) return state;
      const newMessages = [...state.chatMessages];
      const last = newMessages[newMessages.length - 1];
      if (last.role === "assistant") {
        newMessages[newMessages.length - 1] = { ...last, editedFiles: files };
      }
      return { chatMessages: newMessages };
    }),

  clearChat: () => set({ chatMessages: [] }),
}));
