import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useBuilderStore } from "../store/use-builder-store";
import { useCreateFile, useUpdateFile } from "./use-projects";
import type { ChatMessage } from "../types";

interface AiChatRequest {
  message: string;
  projectId: number;
  files: Array<{ name: string; content: string; language: string }>;
  activeFile?: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
}

export function useAiChat() {
  const { addChatMessage, updateLastMessage, setLastMessageFiles, refreshPreview, chatMessages } =
    useBuilderStore();
  const [isProcessing, setIsProcessing] = useState(false);
  const updateFileMutation = useUpdateFile();
  const createFileMutation = useCreateFile();
  const queryClient = useQueryClient();

  const sendMessage = async (
    payload: AiChatRequest,
    getFileIdByName: (name: string) => number | null
  ) => {
    setIsProcessing(true);

    addChatMessage({
      id: Date.now().toString(),
      role: "user",
      content: payload.message,
    });

    const assistantMsgId = (Date.now() + 1).toString();
    addChatMessage({
      id: assistantMsgId,
      role: "assistant",
      content: "",
      isStreaming: true,
    });

    try {
      const apiBase = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${apiBase}/api/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error(`AI request failed: ${res.statusText}`);
      if (!res.body) throw new Error("No readable stream from server");

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";
      const editedFiles: string[] = [];

      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          updateLastMessage("", false);
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const dataStr = line.slice(6).trim();
          if (!dataStr || dataStr === "[DONE]") continue;

          try {
            const data = JSON.parse(dataStr) as {
              content?: string;
              fileEdit?: { name: string; content: string };
              editedFiles?: string[];
              done?: boolean;
              error?: string;
            };

            if (data.done) {
              updateLastMessage("", false);
              if (editedFiles.length > 0) {
                setLastMessageFiles(editedFiles);
              }
            } else if (data.content) {
              updateLastMessage(data.content, true);
            } else if (data.fileEdit) {
              const { name, content } = data.fileEdit;
              const fileId = getFileIdByName(name);

              let language = "html";
              if (name.endsWith(".css")) language = "css";
              else if (name.endsWith(".js") || name.endsWith(".mjs")) language = "javascript";
              else if (name.endsWith(".ts") || name.endsWith(".tsx")) language = "typescript";
              else if (name.endsWith(".json")) language = "json";
              else if (name.endsWith(".md")) language = "markdown";

              if (fileId) {
                await updateFileMutation.mutateAsync({
                  projectId: payload.projectId,
                  fileId,
                  data: { content },
                });
              } else {
                await createFileMutation.mutateAsync({
                  projectId: payload.projectId,
                  data: { name, language, content },
                });
              }

              editedFiles.push(name);
              await queryClient.invalidateQueries({ queryKey: ["projects", payload.projectId] });
              refreshPreview();
            } else if (data.editedFiles) {
              // Server-side summary of all edited files
            } else if (data.error) {
              updateLastMessage(`\n\n⚠️ **Error:** ${data.error}`, false);
            }
          } catch {
            // Ignore individual chunk parse errors
          }
        }
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Unknown error";
      updateLastMessage(`\n\n*Connection error: ${msg}*`, false);
    } finally {
      setIsProcessing(false);
    }
  };

  return { sendMessage, isProcessing };
}
