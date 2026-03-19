import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useBuilderStore } from "../store/use-builder-store";
import { useCreateFile, useUpdateFile } from "./use-projects";
import type { ProjectWithFiles } from "../types";

interface AiChatRequest {
  message: string;
  projectId: number;
  files: Array<{ name: string; content: string; language: string }>;
  activeFile?: string;
}

export function useAiChat() {
  const { addChatMessage, updateLastMessage, refreshPreview } = useBuilderStore();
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
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error(`AI request failed: ${res.statusText}`);
      if (!res.body) throw new Error("No readable stream from server");

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          updateLastMessage("", false);
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const dataStr = line.slice(6).trim();
          if (dataStr === "[DONE]") continue;

          try {
            const data = JSON.parse(dataStr);

            if (data.done) {
              updateLastMessage("", false);
            } else if (data.content) {
              updateLastMessage(data.content, true);
            } else if (data.fileEdit) {
              const { name, content } = data.fileEdit;
              const fileId = getFileIdByName(name);

              // Determine language from file extension
              let language = "html";
              if (name.endsWith(".css")) language = "css";
              else if (name.endsWith(".js")) language = "javascript";
              else if (name.endsWith(".ts")) language = "typescript";
              else if (name.endsWith(".json")) language = "json";

              if (fileId) {
                // Update existing file
                await updateFileMutation.mutateAsync({
                  projectId: payload.projectId,
                  fileId,
                  data: { content },
                });
              } else {
                // Create new file
                await createFileMutation.mutateAsync({
                  projectId: payload.projectId,
                  data: { name, language, content },
                });
              }

              // Refresh project data so editor + preview update
              await queryClient.invalidateQueries({
                queryKey: ["projects", payload.projectId],
              });
              refreshPreview();
            } else if (data.error) {
              updateLastMessage(`\n\n**Error:** ${data.error}`, false);
            }
          } catch {
            // ignore parse errors on individual chunks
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
