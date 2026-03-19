import { useState } from "react";
import { Link } from "wouter";
import { Code2, LogOut, UserPlus, Trash2, ChevronDown, Users, Mail } from "lucide-react";
import { useAuthStore, type TeamMember } from "../store/use-auth-store";

const ROLE_LABELS: Record<TeamMember["role"], string> = {
  owner: "Owner",
  editor: "Editor",
  viewer: "Viewer",
};

const ROLE_COLORS: Record<TeamMember["role"], string> = {
  owner: "bg-purple-500/20 text-purple-300",
  editor: "bg-[#007acc]/20 text-[#4fc3f7]",
  viewer: "bg-gray-500/20 text-gray-300",
};

export default function TeamPage() {
  const { user, signOut, team, inviteMember, removeMember, updateMemberRole } = useAuthStore();
  const [inviting, setInviting] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<TeamMember["role"]>("editor");
  const [error, setError] = useState("");

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) {
      setError("Please fill in all fields.");
      return;
    }
    if (!inviteEmail.includes("@")) {
      setError("Enter a valid email.");
      return;
    }
    inviteMember(inviteName.trim(), inviteEmail.trim(), inviteRole);
    setInviteName("");
    setInviteEmail("");
    setInviteRole("editor");
    setError("");
    setInviting(false);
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
          <Link href="/dashboard" className="px-3 py-1.5 rounded-md text-gray-400 hover:text-white hover:bg-[#2d2d30] text-sm font-medium transition">
            Projects
          </Link>
          <Link href="/team" className="px-3 py-1.5 rounded-md bg-[#007acc]/10 text-[#007acc] text-sm font-medium">
            Team ({team.length})
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-gray-300">
            <img src={user?.avatar} alt={user?.name} className="w-7 h-7 rounded-full" />
            <span className="hidden sm:block">{user?.name}</span>
          </div>
          <button onClick={signOut} className="p-1.5 text-gray-400 hover:text-white hover:bg-[#2d2d30] rounded-md transition" title="Sign out">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Users className="w-6 h-6 text-[#007acc]" /> Team
            </h1>
            <p className="text-gray-400 text-sm mt-1">{team.length} member{team.length !== 1 ? "s" : ""}</p>
          </div>
          <button
            onClick={() => setInviting(true)}
            className="flex items-center gap-2 bg-[#007acc] hover:bg-[#005fa3] text-white px-4 py-2 rounded-lg text-sm font-medium transition"
          >
            <UserPlus className="w-4 h-4" /> Invite Member
          </button>
        </div>

        {/* Invite form */}
        {inviting && (
          <form onSubmit={handleInvite} className="bg-[#252526] border border-[#007acc] rounded-xl p-5 mb-5 flex flex-col gap-3">
            <h3 className="font-semibold text-sm text-white">Invite a team member</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Name</label>
                <input
                  autoFocus
                  type="text"
                  value={inviteName}
                  onChange={(e) => { setInviteName(e.target.value); setError(""); }}
                  placeholder="Jane Smith"
                  className="w-full bg-[#1e1e1e] border border-[#3e3e42] text-white rounded-lg px-3 py-2 text-sm outline-none focus:border-[#007acc]"
                />
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Email</label>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => { setInviteEmail(e.target.value); setError(""); }}
                  placeholder="jane@example.com"
                  className="w-full bg-[#1e1e1e] border border-[#3e3e42] text-white rounded-lg px-3 py-2 text-sm outline-none focus:border-[#007acc]"
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Role</label>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as TeamMember["role"])}
                className="bg-[#1e1e1e] border border-[#3e3e42] text-white rounded-lg px-3 py-2 text-sm outline-none focus:border-[#007acc]"
              >
                <option value="editor">Editor — can edit files</option>
                <option value="viewer">Viewer — read only</option>
              </select>
            </div>
            {error && <p className="text-red-400 text-xs">{error}</p>}
            <div className="flex gap-2 pt-1">
              <button type="submit" className="bg-[#007acc] hover:bg-[#005fa3] text-white px-4 py-2 rounded-lg text-sm font-medium transition">
                Send Invite
              </button>
              <button type="button" onClick={() => setInviting(false)} className="text-gray-400 hover:text-white px-4 py-2 rounded-lg text-sm transition">
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Members list */}
        <div className="bg-[#252526] border border-[#3e3e42] rounded-xl overflow-hidden">
          {team.length === 0 ? (
            <div className="py-12 text-center text-gray-500">
              <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>No team members yet. Invite someone to collaborate!</p>
            </div>
          ) : (
            <div className="divide-y divide-[#3e3e42]">
              {team.map((member) => (
                <div key={member.id} className="flex items-center gap-4 px-5 py-4 hover:bg-[#2d2d30] transition group">
                  <img src={member.avatar} alt={member.name} className="w-10 h-10 rounded-full shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-white truncate">{member.name}</span>
                      {member.id === useAuthStore.getState().user?.id && (
                        <span className="text-xs text-gray-500">(you)</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-gray-400 text-xs mt-0.5">
                      <Mail className="w-3 h-3" />
                      <span className="truncate">{member.email}</span>
                    </div>
                  </div>

                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${ROLE_COLORS[member.role]}`}>
                    {ROLE_LABELS[member.role]}
                  </span>

                  {member.role !== "owner" && (
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                      <div className="relative group/role">
                        <button className="p-1.5 text-gray-400 hover:text-white hover:bg-[#3e3e42] rounded-md transition flex items-center gap-1 text-xs">
                          Change role <ChevronDown className="w-3 h-3" />
                        </button>
                        <div className="absolute right-0 top-8 hidden group-hover/role:flex flex-col bg-[#2d2d30] border border-[#3e3e42] rounded-lg overflow-hidden shadow-xl z-10 min-w-[120px]">
                          {(["editor", "viewer"] as TeamMember["role"][]).map((r) => (
                            <button
                              key={r}
                              onClick={() => updateMemberRole(member.id, r)}
                              className={`px-3 py-2 text-xs text-left hover:bg-[#3e3e42] transition ${member.role === r ? "text-[#007acc]" : "text-gray-300"}`}
                            >
                              {ROLE_LABELS[r]}
                            </button>
                          ))}
                        </div>
                      </div>
                      <button
                        onClick={() => { if (confirm(`Remove ${member.name}?`)) removeMember(member.id); }}
                        className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded-md transition"
                        title="Remove member"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Collaboration info */}
        <div className="mt-6 bg-[#007acc]/10 border border-[#007acc]/30 rounded-xl p-4 flex gap-3">
          <div className="w-8 h-8 bg-[#007acc]/20 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
            <Users className="w-4 h-4 text-[#007acc]" />
          </div>
          <div>
            <h3 className="font-semibold text-sm text-white mb-1">Collaboration</h3>
            <p className="text-gray-400 text-xs leading-relaxed">
              Invited members can view or edit your projects based on their role.
              Editors can modify code and create files. Viewers can only read and preview.
              The owner has full control including project deletion.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
