import { useEffect, useState, useRef } from "react";
import Editor from "@monaco-editor/react";
import { X } from "lucide-react";
import { useBuilderStore } from "../../store/use-builder-store";
import { useProject, useUpdateFile } from "../../hooks/use-projects";

export function CodeEditor() {
  const { activeProjectId, openFileIds, activeFileId, setActiveFile, closeFile } = useBuilderStore();
  const { data: project } = useProject(activeProjectId);
  const updateFile = useUpdateFile();
  
  const [localContent, setLocalContent] = useState<string>("");
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const activeFile = project?.files.find(f => f.id === activeFileId);
  const openFiles = project?.files.filter(f => openFileIds.includes(f.id)) || [];

  useEffect(() => {
    if (activeFile) {
      setLocalContent(activeFile.content);
    } else {
      setLocalContent("");
    }
  }, [activeFile?.id, activeFile?.content]);

  const handleEditorChange = (value: string | undefined) => {
    const val = value || "";
    setLocalContent(val);
    
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    
    typingTimeoutRef.current = setTimeout(() => {
      if (activeProjectId && activeFileId) {
        updateFile.mutate({
          projectId: activeProjectId,
          fileId: activeFileId,
          data: { content: val }
        });
      }
    }, 1000); // 1 second debounce
  };

  if (!activeProjectId || openFileIds.length === 0) {
    return (
      <div className="h-full bg-[#1e1e1e] flex items-center justify-center border-r border-border">
        <div className="text-center text-muted-foreground">
          <div className="text-4xl mb-4 opacity-20 mx-auto w-fit">{'</>'}</div>
          <p>Select a file from the explorer to edit.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-[#1e1e1e] border-r border-border min-w-0">
      <div className="flex bg-[#2d2d2d] overflow-x-auto select-none no-scrollbar h-[35px] shrink-0 border-b border-black">
        {openFiles.map(file => (
          <div 
            key={file.id}
            onClick={() => setActiveFile(file.id)}
            className={`flex items-center px-4 py-1.5 text-sm min-w-fit cursor-pointer border-r border-[#1e1e1e] border-t-2 ${
              activeFileId === file.id 
                ? "bg-[#1e1e1e] text-white border-t-primary" 
                : "bg-[#2d2d2d] text-gray-400 border-t-transparent hover:bg-[#333333]"
            }`}
          >
            <span className="mr-2">{file.name}</span>
            <button 
              onClick={(e) => { e.stopPropagation(); closeFile(file.id); }}
              className="hover:bg-[#444] rounded p-0.5 text-gray-400 hover:text-white"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex-1 min-h-0 relative">
        {activeFile ? (
          <Editor
            height="100%"
            language={activeFile.language}
            theme="vs-dark"
            value={localContent}
            onChange={handleEditorChange}
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              fontFamily: "var(--font-mono)",
              wordWrap: "on",
              padding: { top: 16 },
              scrollBeyondLastLine: false,
              smoothScrolling: true,
              cursorBlinking: "smooth"
            }}
          />
        ) : (
          <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
            No active file
          </div>
        )}
      </div>
    </div>
  );
}
