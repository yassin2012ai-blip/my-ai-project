import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useBuilderStore } from "../../store/use-builder-store";
import { useProject } from "../../hooks/use-projects";
import { useAiChat } from "../../hooks/use-ai-chat";

export function ChatPanel() {
  const [input, setInput] = useState("");
  const { chatMessages, activeProjectId, activeFileId } = useBuilderStore();
  const { data: project } = useProject(activeProjectId);
  const { sendMessage, isProcessing } = useAiChat();
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const handleSend = () => {
    if (!input.trim() || !activeProjectId || !project) return;
    
    const activeFile = project.files.find(f => f.id === activeFileId);
    
    sendMessage(
      {
        message: input,
        projectId: activeProjectId,
        files: project.files.map(f => ({
          name: f.name,
          content: f.content,
          language: f.language
        })),
        activeFile: activeFile?.name
      },
      (name: string) => project.files.find(f => f.name === name)?.id || null
    );
    
    setInput("");
  };

  return (
    <div className="h-full bg-sidebar flex flex-col min-w-0">
      <div className="h-[35px] shrink-0 bg-sidebar border-b border-sidebar-border flex items-center px-4">
        <Sparkles className="h-4 w-4 mr-2 text-primary" />
        <span className="text-xs font-semibold text-sidebar-foreground uppercase tracking-wider">AI Assistant</span>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-6 no-scrollbar relative">
        {chatMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground space-y-4 px-4">
            <Bot className="h-12 w-12 opacity-20" />
            <p className="text-sm">Hi! I can help you write code, fix bugs, or build UI components.</p>
            <p className="text-xs opacity-60">Try asking: "Add a stylish navbar to index.html"</p>
          </div>
        ) : (
          chatMessages.map((msg, idx) => (
            <div key={msg.id || idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`flex max-w-[90%] ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
                <div className={`shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${
                  msg.role === "user" ? "bg-primary text-primary-foreground ml-3" : "bg-accent text-accent-foreground mr-3"
                }`}>
                  {msg.role === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>
                
                <div className={`p-3 rounded-xl text-sm ${
                  msg.role === "user" 
                    ? "bg-primary text-primary-foreground rounded-tr-sm" 
                    : "bg-secondary text-secondary-foreground rounded-tl-sm shadow-md"
                }`}>
                  {msg.role === "user" ? (
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  ) : (
                    <div className="prose prose-invert max-w-none">
                      <ReactMarkdown>{msg.content || (msg.isStreaming ? "..." : "")}</ReactMarkdown>
                      {msg.isStreaming && <span className="inline-block w-2 h-4 bg-primary animate-pulse ml-1 align-middle"></span>}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-sidebar border-t border-sidebar-border shrink-0">
        <div className="relative flex items-center">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={activeProjectId ? "Ask AI to edit files..." : "Select a project first"}
            disabled={!activeProjectId || isProcessing}
            className="w-full bg-background border border-border text-foreground rounded-xl py-3 pl-4 pr-12 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary resize-none disabled:opacity-50 min-h-[48px] max-h-[120px]"
            rows={1}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || !activeProjectId || isProcessing}
            className="absolute right-2 p-2 bg-primary text-primary-foreground rounded-lg disabled:opacity-50 hover:bg-primary/90 transition-all active:scale-95"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
