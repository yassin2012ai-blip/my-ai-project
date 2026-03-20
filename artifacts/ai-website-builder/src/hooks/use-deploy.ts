import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const API_BASE = `${import.meta.env.BASE_URL}api`;

interface DeployResult {
  url: string;
  slug: string;
  repoName: string;
}

interface DeploymentStatus {
  deployed: boolean;
  url?: string;
  slug?: string;
  publishedAt?: string;
}

export function useDeployment(projectId: number | null) {
  return useQuery<DeploymentStatus>({
    queryKey: ["deployment", projectId],
    queryFn: async () => {
      if (!projectId) return { deployed: false };
      const res = await fetch(`${API_BASE}/projects/${projectId}/deployment`);
      if (!res.ok) return { deployed: false };
      return res.json();
    },
    enabled: !!projectId,
    staleTime: 30_000,
  });
}

export function useDeployProject() {
  const qc = useQueryClient();
  return useMutation<DeployResult, Error, number>({
    mutationFn: async (projectId: number) => {
      const res = await fetch(`${API_BASE}/projects/${projectId}/deploy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Deployment failed");
      return data as DeployResult;
    },
    onSuccess: (_, projectId) => {
      qc.invalidateQueries({ queryKey: ["deployment", projectId] });
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}
