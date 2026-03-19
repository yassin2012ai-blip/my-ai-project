import { useState } from "react";
import { Folder, FileCode2, FileJson, File, Plus, Trash2 } from "lucide-react";
import { useBuilderStore } from "../../store/use-builder-store";
import { useProject, useCreateFile, useDeleteFile } from "../../hooks/use-projects";

export function FileExplorer() {
  const { activeProjectId, openFile, activeFileId } = useBuilderStore();
  const { data: project, isLoading } = useProject(activeProjectId);
  const createFile = useCreateFile();
  const deleteFile = useDeleteFile();
  
  const [isAddingFile, setIsAddingFile] = useState(false);
  const [newFileName, setNewFileName] = useState("");

  if (!activeProjectId) {
    return (
      <div className="h-full bg-sidebar flex items-center justify-center p-4 text-center text-muted-foreground text-sm">
        Select or create a project to view files.
      </div>
    );
  }

  if (isLoading) {
    return <div className="h-full bg-sidebar p-4 text-muted-foreground text-sm">Loading explorer...</div>;
  }

  const handleCreateFile = async () => {
    if (!newFileName.trim()) return;
    
    let lang = "plaintext";
    if (newFileName.endsWith(".html")) lang = "html";
    else if (newFileName.endsWith(".css")) lang = "css";
    else if (newFileName.endsWith(".js")) lang = "javascript";
    
    await createFile.mutateAsync({
      projectId: activeProjectId,
      data: { name: newFileName, language: lang, content: "" }
    });
    
    setNewFileName("");
    setIsAddingFile(false);
  };

  const getFileIcon = (name: string) => {
    if (name.endsWith(".html")) return <FileCode2 className="h-4 w-4 text-orange-400" />;
    if (name.endsWith(".css")) return <FileCode2 className="h-4 w-4 text-blue-400" />;
    if (name.endsWith(".js") || name.endsWith(".ts")) return <FileJson className="h-4 w-4 text-yellow-400" />;
    return <File className="h-4 w-4 text-muted-foreground" />;
  };

  return (
    <div className="h-full bg-sidebar border-r border-sidebar-border flex flex-col">
      <div className="px-3 py-2 flex items-center justify-between group">
        <h2 className="text-xs font-semibold text-sidebar-foreground uppercase tracking-wider flex items-center">
          <Folder className="h-3.5 w-3.5 mr-1.5" />
          Explorer
        </h2>
        <button 
          onClick={() => setIsAddingFile(true)}
          className="text-muted-foreground hover:text-foreground transition-colors opacity-0 group-hover:opacity-100"
          title="New File"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-1">
        {isAddingFile && (
          <div className="px-3 py-1 text-sm flex items-center">
            <File className="h-4 w-4 mr-2 text-muted-foreground shrink-0" />
            <input
              type="text"
              autoFocus
              className="bg-background border border-primary text-foreground text-xs w-full px-1 py-0.5 outline-none"
              placeholder="index.html"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreateFile();
                if (e.key === "Escape") setIsAddingFile(false);
              }}
              onBlur={() => setIsAddingFile(false)}
            />
          </div>
        )}

        {project?.files.map((file) => (
          <div 
            key={file.id}
            className={`px-3 py-1 text-sm flex items-center justify-between cursor-pointer group transition-colors ${
              activeFileId === file.id ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
            }`}
            onClick={() => openFile(file.id)}
          >
            <div className="flex items-center truncate">
              {getFileIcon(file.name)}
              <span className="ml-2 truncate">{file.name}</span>
            </div>
            
            <button 
              onClick={(e) => {
                e.stopPropagation();
                if(confirm(`Delete ${file.name}?`)) {
                  deleteFile.mutate({ projectId: activeProjectId, fileId: file.id });
                }
              }}
              className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive p-0.5 rounded"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
