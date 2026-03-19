import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { 
  Project, 
  ProjectWithFiles, 
  ProjectFile, 
  CreateProjectBody, 
  CreateProjectFileBody,
  UpdateProjectFileBody 
} from "../types";

const API_BASE = "/api/projects";

// --- Projects ---

export function useProjects() {
  return useQuery({
    queryKey: ["projects"],
    queryFn: async () => {
      const res = await fetch(API_BASE);
      if (!res.ok) throw new Error("Failed to fetch projects");
      return (await res.json()) as Project[];
    }
  });
}

export function useProject(id: number | null) {
  return useQuery({
    queryKey: ["projects", id],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/${id}`);
      if (!res.ok) throw new Error("Failed to fetch project");
      return (await res.json()) as ProjectWithFiles;
    },
    enabled: !!id
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateProjectBody) => {
      const res = await fetch(API_BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error("Failed to create project");
      return (await res.json()) as Project;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects"] })
  });
}

// --- Files ---

export function useCreateFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ projectId, data }: { projectId: number; data: CreateProjectFileBody }) => {
      const res = await fetch(`${API_BASE}/${projectId}/files`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error("Failed to create file");
      return (await res.json()) as ProjectFile;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["projects", variables.projectId] });
    }
  });
}

export function useUpdateFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ projectId, fileId, data }: { projectId: number; fileId: number; data: UpdateProjectFileBody }) => {
      const res = await fetch(`${API_BASE}/${projectId}/files/${fileId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error("Failed to update file");
      return (await res.json()) as ProjectFile;
    },
    onMutate: async ({ projectId, fileId, data }) => {
      // Optimistic update for snappy editor experience
      await queryClient.cancelQueries({ queryKey: ["projects", projectId] });
      const previousProject = queryClient.getQueryData<ProjectWithFiles>(["projects", projectId]);
      
      if (previousProject) {
        queryClient.setQueryData<ProjectWithFiles>(["projects", projectId], {
          ...previousProject,
          files: previousProject.files.map(f => 
            f.id === fileId ? { ...f, ...data } as ProjectFile : f
          )
        });
      }
      return { previousProject };
    },
    onError: (_err, variables, context) => {
      if (context?.previousProject) {
        queryClient.setQueryData(["projects", variables.projectId], context.previousProject);
      }
    },
    onSettled: (_, __, variables) => {
      queryClient.invalidateQueries({ queryKey: ["projects", variables.projectId] });
    }
  });
}

export function useDeleteFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ projectId, fileId }: { projectId: number; fileId: number }) => {
      const res = await fetch(`${API_BASE}/${projectId}/files/${fileId}`, {
        method: "DELETE"
      });
      if (!res.ok) throw new Error("Failed to delete file");
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["projects", variables.projectId] });
    }
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`${API_BASE}/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete project");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects"] }),
  });
}
