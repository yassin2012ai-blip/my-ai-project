import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Plus, Code2, Trash2, ExternalLink, Users, LogOut,
  Clock, Rocket, CheckCircle2, AlertCircle, Loader2, Globe
} from "lucide-react";
import { useProjects, useCreateProject, useDeleteProject } from "../hooks/use-projects";
import { useAuthStore } from "../store/use-auth-store";
import { useBuilderStore } from "../store/use-builder-store";
import { useDeployProject, useDeployment } from "../hooks/use-deploy";
import { formatDistanceToNow } from "date-fns";

function DeployButton({ projectId }: { projectId: number }) {
  const deploy = useDeployProject();
  const { data: deployment, refetch } = useDeployment(projectId);
  const [error, setError] = useState("");

  const handleDeploy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setError("");
    try {
      await deploy.mutateAsync(projectId);
      refetch();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Deployment failed");
    }
  };

  const isDeploying = deploy.isPending;

  if (isDeploying) {
    return (
      <div className="mt-3 flex items-center gap-2 text-xs text-[#007acc]">
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        <span>Deploying… this takes ~30s</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-3">
        <div className="flex items-start gap-1.5 text-xs text-red-400 mb-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span className="line-clamp-2">{error}</span>
        </div>
        <button
          onClick={handleDeploy}
          className="text-xs bg-[#007acc] hover:bg-[#005fa3] text-white px-2.5 py-1 rounded transition"
        >
          Retry Deploy
        </button>
      </div>
    );
  }

  if (deployment?.deployed && deployment.url) {
    return (
      <div className="mt-3">
        <div className="flex items-center gap-1.5 text-xs text-green-400 mb-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Deployed</span>
        </div>
        <a
          href={deployment.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-1 text-xs text-[#007acc] hover:underline truncate"
        >
          <Globe className="w-3 h-3 shrink-0" />
          <span className="truncate">{deployment.url.replace("https://", "")}</span>
          <ExternalLink className="w-3 h-3 shrink-0" />
        </a>
        <button
          onClick={handleDeploy}
          className="mt-2 text-xs text-gray-500 hover:text-white transition"
        >
          Redeploy
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={handleDeploy}
      className="mt-3 flex items-center gap-1.5 text-xs bg-[#1e1e1e] border border-[#3e3e42] hover:border-[#007acc] hover:text-[#007acc] text-gray-400 px-2.5 py-1.5 rounded-lg transition"
    >
      <Rocket className="w-3.5 h-3.5" />
      Deploy to Vercel
    </button>
  );
}

export default function DashboardPage() {
  const { user, signOut, team } = useAuthStore();
  const { data: projects, isLoading } = useProjects();
  const createProject = useCreateProject();
  const deleteProject = useDeleteProject();
  const { setActiveProject } = useBuilderStore();
  const [, setLocation] = useLocation();

  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const p = await createProject.mutateAsync({ name: newName.trim() });
    setNewName("");
    setCreating(false);
    setActiveProject(p.id);
    setLocation("/builder");
  };

  const handleOpen = (id: number) => {
    setActiveProject(id);
    setLocation("/builder");
  };

  const handleDelete = async (e: React.MouseEvent, id: number, name: string) => {
    e.stopPropagation();
    if (!confirm(`Delete project "${name}"?`)) return;
    await deleteProject.mutateAsync(id);
  };

  return (
    <div className="min-h-screen bg-[#1e1e1e] text-white">
      {/* Top Nav */}
      <header className="bg-[#252526] border-b border-[#3e3e42] px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#007acc] rounded-lg flex items-center justify-center">
            <Code2 className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-sm">AI Website Builder</span>
        </div>

        <nav className="flex items-center gap-1">
          <Link href="/dashboard" className="px-3 py-1.5 rounded-md bg-[#007acc]/10 text-[#007acc] text-sm font-medium">
            Projects
          </Link>
          <Link href="/team" className="px-3 py-1.5 rounded-md text-gray-400 hover:text-white hover:bg-[#2d2d30] text-sm font-medium transition">
            Team ({team.length})
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-gray-300">
            <img src={user?.avatar} alt={user?.name} className="w-7 h-7 rounded-full" />
            <span className="hidden sm:block">{user?.name}</span>
          </div>
          <button
            onClick={signOut}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-[#2d2d30] rounded-md transition"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">My Projects</h1>
            <p className="text-gray-400 text-sm mt-1">
              {projects?.length ?? 0} project{projects?.length !== 1 ? "s" : ""}
            </p>
          </div>
          <button
            onClick={() => setCreating(true)}
            className="flex items-center gap-2 bg-[#007acc] hover:bg-[#005fa3] text-white px-4 py-2 rounded-lg text-sm font-medium transition"
          >
            <Plus className="w-4 h-4" /> New Project
          </button>
        </div>

        {/* New project inline form */}
        {creating && (
          <form
            onSubmit={handleCreate}
            className="mb-4 bg-[#252526] border border-[#007acc] rounded-xl p-4 flex gap-3 items-center"
          >
            <input
              autoFocus
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Project name…"
              className="flex-1 bg-[#1e1e1e] border border-[#3e3e42] text-white rounded-lg px-3 py-2 text-sm outline-none focus:border-[#007acc]"
            />
            <button
              type="submit"
              disabled={createProject.isPending}
              className="bg-[#007acc] hover:bg-[#005fa3] text-white px-4 py-2 rounded-lg text-sm font-medium transition disabled:opacity-50"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="text-gray-400 hover:text-white px-3 py-2 rounded-lg text-sm transition"
            >
              Cancel
            </button>
          </form>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-[#252526] rounded-xl p-5 animate-pulse h-40 border border-[#3e3e42]" />
            ))}
          </div>
        ) : projects?.length === 0 ? (
          <div className="text-center py-20 text-gray-500">
            <Code2 className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium text-gray-400 mb-1">No projects yet</p>
            <p className="text-sm">Create your first project to get started</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects?.map((project) => (
              <div
                key={project.id}
                onClick={() => handleOpen(project.id)}
                className="bg-[#252526] border border-[#3e3e42] hover:border-[#007acc] rounded-xl p-5 cursor-pointer group transition-all hover:shadow-lg hover:shadow-[#007acc]/10 flex flex-col"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 bg-[#007acc]/20 rounded-lg flex items-center justify-center shrink-0">
                    <Code2 className="w-5 h-5 text-[#007acc]" />
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleOpen(project.id); }}
                      className="p-1.5 rounded-md text-gray-400 hover:text-white hover:bg-[#2d2d30] transition"
                      title="Open Editor"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => handleDelete(e, project.id, project.name)}
                      className="p-1.5 rounded-md text-gray-400 hover:text-red-400 hover:bg-red-400/10 transition"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="font-semibold text-white mb-1 truncate">{project.name}</h3>
                {project.description && (
                  <p className="text-gray-400 text-xs mb-2 line-clamp-2">{project.description}</p>
                )}
                <div className="flex items-center gap-1 text-gray-500 text-xs">
                  <Clock className="w-3 h-3" />
                  <span>Updated {formatDistanceToNow(new Date(project.updatedAt), { addSuffix: true })}</span>
                </div>

                <DeployButton projectId={project.id} />
              </div>
            ))}
          </div>
        )}

        {/* Team preview */}
        {team.length > 0 && (
          <div className="mt-10 bg-[#252526] border border-[#3e3e42] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#007acc]" />
                <h2 className="font-semibold text-sm">Team</h2>
              </div>
              <Link href="/team" className="text-[#007acc] text-xs hover:underline">
                Manage →
              </Link>
            </div>
            <div className="flex -space-x-2">
              {team.slice(0, 5).map((m) => (
                <img
                  key={m.id}
                  src={m.avatar}
                  alt={m.name}
                  title={m.name}
                  className="w-8 h-8 rounded-full border-2 border-[#252526]"
                />
              ))}
              {team.length > 5 && (
                <div className="w-8 h-8 rounded-full border-2 border-[#252526] bg-[#3e3e42] flex items-center justify-center text-xs text-gray-400">
                  +{team.length - 5}
                </div>
              )}
              <span className="ml-4 self-center text-gray-400 text-sm">
                {team.length} member{team.length !== 1 ? "s" : ""}
              </span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
