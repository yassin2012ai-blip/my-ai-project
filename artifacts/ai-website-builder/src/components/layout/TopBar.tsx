import { Play, Code2, Plus, RefreshCw, LayoutDashboard, Users, LogOut } from "lucide-react";
import { Link } from "wouter";
import { useBuilderStore } from "../../store/use-builder-store";
import { useProjects, useCreateProject } from "../../hooks/use-projects";
import { useAuthStore } from "../../store/use-auth-store";
import { useState } from "react";

export function TopBar() {
  const { data: projects, isLoading } = useProjects();
  const { activeProjectId, setActiveProject, refreshPreview } = useBuilderStore();
  const { user, signOut } = useAuthStore();
  const createProject = useCreateProject();

  const [isCreating, setIsCreating] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");

  const handleCreate = async () => {
    if (!newProjectName.trim()) return;
    const p = await createProject.mutateAsync({ name: newProjectName.trim() });
    setActiveProject(p.id);
    setIsCreating(false);
    setNewProjectName("");
  };

  const activeProject = projects?.find((p) => p.id === activeProjectId);

  return (
    <header className="h-11 border-b border-[#3e3e42] bg-[#252526] flex items-center justify-between px-3 select-none shrink-0">
      {/* Left: Logo + Project Selector */}
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="flex items-center gap-1.5 text-[#007acc] hover:text-[#4fc3f7] transition">
          <Code2 className="h-4 w-4" />
          <span className="font-semibold text-xs tracking-wide hidden sm:block">AI Builder</span>
        </Link>

        <div className="w-px h-4 bg-[#3e3e42]" />

        {/* Project selector */}
        {isLoading ? (
          <div className="text-xs text-gray-500 animate-pulse">Loading…</div>
        ) : isCreating ? (
          <div className="flex items-center gap-1">
            <input
              type="text"
              autoFocus
              placeholder="Project name"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreate();
                if (e.key === "Escape") setIsCreating(false);
              }}
              className="bg-[#1e1e1e] border border-[#007acc] text-white text-xs rounded px-2 py-1 w-32 outline-none"
            />
            <button onClick={handleCreate} disabled={createProject.isPending} className="text-xs bg-[#007acc] text-white px-2 py-1 rounded hover:bg-[#005fa3] transition disabled:opacity-50">
              Save
            </button>
            <button onClick={() => setIsCreating(false)} className="text-xs text-gray-400 hover:text-white px-2 py-1 rounded transition">
              ✕
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <select
              value={activeProjectId || ""}
              onChange={(e) => setActiveProject(Number(e.target.value))}
              className="bg-[#1e1e1e] border border-[#3e3e42] text-white text-xs rounded px-2 py-1.5 outline-none focus:border-[#007acc] w-40 truncate"
            >
              <option value="" disabled>Select project…</option>
              {projects?.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <button
              onClick={() => setIsCreating(true)}
              className="p-1.5 text-gray-400 hover:text-white hover:bg-[#2d2d30] rounded transition"
              title="New Project"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Center: project name tag */}
      {activeProject && (
        <span className="hidden md:block text-xs text-gray-500 absolute left-1/2 -translate-x-1/2">
          {activeProject.name}
        </span>
      )}

      {/* Right: Actions + Nav */}
      <div className="flex items-center gap-2">
        <button
          onClick={refreshPreview}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[#2d2d30] text-gray-300 hover:text-white hover:bg-[#3e3e42] rounded transition"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span className="hidden sm:block">Refresh</span>
        </button>
        <button
          onClick={refreshPreview}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[#007acc] text-white hover:bg-[#005fa3] rounded transition"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>Run</span>
        </button>

        <div className="w-px h-4 bg-[#3e3e42] mx-1" />

        <Link href="/dashboard" className="p-1.5 text-gray-400 hover:text-white hover:bg-[#2d2d30] rounded transition" title="Dashboard">
          <LayoutDashboard className="h-4 w-4" />
        </Link>
        <Link href="/team" className="p-1.5 text-gray-400 hover:text-white hover:bg-[#2d2d30] rounded transition" title="Team">
          <Users className="h-4 w-4" />
        </Link>

        {user && (
          <img src={user.avatar} alt={user.name} title={user.name} className="w-6 h-6 rounded-full ml-1 cursor-pointer" onClick={signOut} />
        )}
      </div>
    </header>
  );
}
