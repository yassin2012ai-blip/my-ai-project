import { useState } from "react";
import { useBuilderStore } from "../store/use-builder-store";
import { useUpdateFile } from "./use-projects";

interface AiChatRequest {
  message: string;
  projectId: number;
  files: Array<{ name: string; content: string; language: string }>;
  activeFile?: string;
}

export function useAiChat() {
  const { addChatMessage, updateLastMessage } = useBuilderStore();
  const [isProcessing, setIsProcessing] = useState(false);
  const updateFileMutation = useUpdateFile();

  const sendMessage = async (payload: AiChatRequest, getFileIdByName: (name: string) => number | null) => {
    setIsProcessing(true);
    
    // Add user message
    addChatMessage({
      id: Date.now().toString(),
      role: "user",
      content: payload.message
    });

    // Setup empty assistant message
    const assistantMsgId = (Date.now() + 1).toString();
    addChatMessage({
      id: assistantMsgId,
      role: "assistant",
      content: "",
      isStreaming: true
    });

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error("Failed to communicate with AI");
      if (!res.body) throw new Error("No readable stream");

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          updateLastMessage("", false); // Mark stream done
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        
        // Parse SSE format
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || ""; // keep incomplete chunk in buffer

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.replace("data: ", "");
            if (dataStr === "[DONE]") continue;

            try {
              const data = JSON.parse(dataStr);
              if (data.done) {
                updateLastMessage("", false);
              } else if (data.content) {
                updateLastMessage(data.content, true);
              } else if (data.fileEdit) {
                // Apply file edit automatically
                const fileId = getFileIdByName(data.fileEdit.name);
                if (fileId && payload.projectId) {
                  updateFileMutation.mutate({
                    projectId: payload.projectId,
                    fileId,
                    data: { content: data.fileEdit.content }
                  });
                }
              } else if (data.error) {
                updateLastMessage(`\n\n**Error:** ${data.error}`, false);
              }
            } catch (e) {
              console.error("Failed to parse chunk", e);
            }
          }
        }
      }
    } catch (error) {
      updateLastMessage("\n\n*An error occurred while connecting to the AI.*", false);
    } finally {
      setIsProcessing(false);
    }
  };

  return { sendMessage, isProcessing };
}
