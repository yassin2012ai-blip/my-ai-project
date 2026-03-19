import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "owner" | "editor" | "viewer";
  avatar: string;
  joinedAt: string;
}

interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
}

interface AuthState {
  user: User | null;
  isSignedIn: boolean;
  team: TeamMember[];
  signIn: (name: string, email: string) => void;
  signOut: () => void;
  inviteMember: (name: string, email: string, role: TeamMember["role"]) => void;
  removeMember: (id: string) => void;
  updateMemberRole: (id: string, role: TeamMember["role"]) => void;
}

function getAvatar(name: string) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=007acc&color=fff&size=64`;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isSignedIn: false,
      team: [],

      signIn: (name, email) => {
        const user: User = {
          id: crypto.randomUUID(),
          name,
          email,
          avatar: getAvatar(name),
        };
        const existingOwner = get().team.find((m) => m.role === "owner");
        if (!existingOwner) {
          set((s) => ({
            user,
            isSignedIn: true,
            team: [
              ...s.team,
              {
                id: user.id,
                name,
                email,
                role: "owner",
                avatar: getAvatar(name),
                joinedAt: new Date().toISOString(),
              },
            ],
          }));
        } else {
          set({ user, isSignedIn: true });
        }
      },

      signOut: () => set({ user: null, isSignedIn: false }),

      inviteMember: (name, email, role) => {
        set((s) => ({
          team: [
            ...s.team,
            {
              id: crypto.randomUUID(),
              name,
              email,
              role,
              avatar: getAvatar(name),
              joinedAt: new Date().toISOString(),
            },
          ],
        }));
      },

      removeMember: (id) =>
        set((s) => ({ team: s.team.filter((m) => m.id !== id) })),

      updateMemberRole: (id, role) =>
        set((s) => ({
          team: s.team.map((m) => (m.id === id ? { ...m, role } : m)),
        })),
    }),
    { name: "ai-builder-auth" }
  )
);
