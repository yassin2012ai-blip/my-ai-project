import { Play, Code2, Plus, RefreshCw } from "lucide-react";
import { useBuilderStore } from "../../store/use-builder-store";
import { useProjects, useCreateProject } from "../../hooks/use-projects";
import { useState } from "react";

export function TopBar() {
  const { data: projects, isLoading } = useProjects();
  const { activeProjectId, setActiveProject, refreshPreview } = useBuilderStore();
  const createProject = useCreateProject();
  
  const [isCreating, setIsCreating] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");

  const handleCreate = async () => {
    if (!newProjectName.trim()) return;
    const p = await createProject.mutateAsync({ name: newProjectName });
    setActiveProject(p.id);
    setIsCreating(false);
    setNewProjectName("");
  };

  return (
    <header className="h-12 border-b border-border bg-card flex items-center justify-between px-4 select-none">
      <div className="flex items-center space-x-4">
        <div className="flex items-center text-primary">
          <Code2 className="h-5 w-5 mr-2" />
          <span className="font-semibold text-sm tracking-wide">AI Builder</span>
        </div>
        
        <div className="h-5 w-px bg-border mx-2"></div>
        
        {isLoading ? (
          <div className="text-sm text-muted-foreground animate-pulse">Loading...</div>
        ) : (
          <div className="flex items-center space-x-2">
            <select 
              value={activeProjectId || ""} 
              onChange={(e) => setActiveProject(Number(e.target.value))}
              className="bg-background border border-border text-sm rounded px-2 py-1 outline-none focus:ring-1 focus:ring-primary w-48 truncate text-foreground"
            >
              <option value="" disabled>Select a Project</option>
              {projects?.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            
            {isCreating ? (
              <div className="flex items-center space-x-1">
                <input 
                  type="text"
                  autoFocus
                  placeholder="Project name"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                  className="bg-background border border-primary text-sm rounded px-2 py-1 w-32 outline-none text-foreground"
                />
                <button 
                  onClick={handleCreate}
                  disabled={createProject.isPending}
                  className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded hover:bg-primary/90 transition-colors"
                >
                  Save
                </button>
                <button 
                  onClick={() => setIsCreating(false)}
                  className="text-xs bg-secondary text-secondary-foreground px-2 py-1 rounded hover:bg-secondary/80 transition-colors"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button 
                onClick={() => setIsCreating(true)}
                className="text-muted-foreground hover:text-foreground p-1 rounded transition-colors bg-secondary/50 hover:bg-secondary"
                title="New Project"
              >
                <Plus className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center space-x-2">
        <button 
          onClick={refreshPreview}
          className="flex items-center px-3 py-1.5 text-sm font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded transition-colors"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </button>
        <button 
          onClick={refreshPreview}
          className="flex items-center px-3 py-1.5 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 rounded transition-colors shadow-lg shadow-primary/20"
        >
          <Play className="h-4 w-4 mr-2 fill-current" />
          Run
        </button>
      </div>
    </header>
  );
}
