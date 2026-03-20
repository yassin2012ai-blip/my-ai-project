import { Router, type IRouter } from "express";
import { db, projectsTable, projectFilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const VERCEL_TOKEN = process.env.VERCEL_TOKEN;

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

function toBase64(str: string): string {
  return Buffer.from(str, "utf-8").toString("base64");
}

async function githubRequest(path: string, method: string, body?: unknown) {
  const res = await fetch(`https://api.github.com${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json() as Record<string, unknown>;
  if (!res.ok) throw new Error(`GitHub ${method} ${path} → ${res.status}: ${(data.message as string) ?? JSON.stringify(data)}`);
  return data;
}

let _cachedUsername: string | null = null;
async function getGithubUsername(): Promise<string> {
  if (_cachedUsername) return _cachedUsername;
  const user = await githubRequest("/user", "GET") as { login: string };
  _cachedUsername = user.login;
  return _cachedUsername;
}

async function getOrCreateRepo(repoName: string, owner: string): Promise<string> {
  // Try to get existing repo
  try {
    const repo = await githubRequest(`/repos/${owner}/${repoName}`, "GET") as { full_name: string };
    return repo.full_name;
  } catch {
    // Create new repo — auto_init:true gives it an initial commit so Contents API works immediately
    const created = await githubRequest("/user/repos", "POST", {
      name: repoName,
      private: false,
      auto_init: true,
      description: "Deployed via AI Website Builder",
    }) as { full_name: string };
    // Give GitHub a moment to finish initializing
    await new Promise((r) => setTimeout(r, 2000));
    return created.full_name;
  }
}

async function pushFilesToRepo(
  repoFullName: string,
  files: { name: string; content: string }[]
) {
  const [owner, repo] = repoFullName.split("/");

  // Push files sequentially using the Contents API — works on both empty and existing repos
  for (const file of files) {
    let existingSha: string | undefined;

    // Check if the file already exists (need its sha to update)
    try {
      const existing = await githubRequest(
        `/repos/${owner}/${repo}/contents/${file.name}`,
        "GET"
      ) as { sha?: string };
      existingSha = existing.sha as string | undefined;
    } catch {
      // File doesn't exist yet — that's fine, we'll create it
    }

    const payload: Record<string, unknown> = {
      message: `Update ${file.name} via AI Website Builder`,
      content: toBase64(file.content),
    };
    if (existingSha) payload.sha = existingSha;

    await githubRequest(
      `/repos/${owner}/${repo}/contents/${file.name}`,
      "PUT",
      payload
    );
  }
}

async function deployToVercel(
  projectSlug: string,
  files: { name: string; content: string }[]
): Promise<string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${VERCEL_TOKEN}`,
    "Content-Type": "application/json",
  };

  const teamId = process.env.VERCEL_TEAM_ID;
  const qs = teamId ? `?teamId=${teamId}` : "";

  // Deploy using Vercel's file-upload API (no GitHub connection needed)
  const deployPayload = {
    name: projectSlug,
    files: files.map((f) => ({
      file: f.name,
      data: f.content,
      encoding: "utf-8",
    })),
    projectSettings: {
      framework: null,
    },
    target: "production",
  };

  const deployRes = await fetch(`https://api.vercel.com/v13/deployments${qs}`, {
    method: "POST",
    headers,
    body: JSON.stringify(deployPayload),
  });

  const deployData = await deployRes.json() as Record<string, unknown>;
  if (!deployRes.ok) {
    throw new Error(
      `Vercel deploy failed: ${(deployData.error as Record<string, string>)?.message ?? JSON.stringify(deployData)}`
    );
  }

  const deploymentId = deployData.id as string;
  const immediateUrl = deployData.url as string;

  // Poll for ready state (up to ~90 seconds)
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    const statusRes = await fetch(
      `https://api.vercel.com/v13/deployments/${deploymentId}${qs}`,
      { headers }
    );
    const status = await statusRes.json() as { readyState?: string; url?: string };

    if (status.readyState === "READY") {
      return `https://${status.url ?? immediateUrl}`;
    }
    if (status.readyState === "ERROR" || status.readyState === "CANCELED") {
      throw new Error(`Vercel deployment reached state: ${status.readyState}`);
    }
  }

  // Return best-effort URL if polling times out
  return `https://${immediateUrl}`;
}

router.post("/projects/:id/deploy", async (req, res) => {
  if (!GITHUB_TOKEN || !VERCEL_TOKEN) {
    return res.status(500).json({
      error: "GITHUB_TOKEN and VERCEL_TOKEN must be set in environment secrets.",
    });
  }

  let step = "loading project";
  try {
    const projectId = parseInt(req.params.id);

    const [project] = await db
      .select()
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId));
    if (!project) return res.status(404).json({ error: "Project not found" });

    const files = await db
      .select()
      .from(projectFilesTable)
      .where(eq(projectFilesTable.projectId, projectId));
    if (!files.length)
      return res.status(400).json({ error: "Project has no files to deploy" });

    const slug = project.slug || `ai-builder-${toSlug(project.name)}-${projectId}`;
    const filePayload = files.map((f) => ({ name: f.name, content: f.content }));

    step = "creating GitHub repository";
    const owner = await getGithubUsername();
    const repoFullName = await getOrCreateRepo(slug, owner);

    step = "pushing files to GitHub";
    await pushFilesToRepo(repoFullName, filePayload);

    step = "deploying to Vercel";
    const liveUrl = await deployToVercel(slug, filePayload);

    step = "saving deployment record";
    await db
      .update(projectsTable)
      .set({ slug, publishedAt: new Date(), updatedAt: new Date() })
      .where(eq(projectsTable.id, projectId));

    return res.json({ url: liveUrl, slug, repoName: repoFullName });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`Deploy failed at step "${step}":`, msg);
    return res.status(500).json({ error: `Failed at "${step}": ${msg}` });
  }
});

router.get("/projects/:id/deployment", async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const [project] = await db
      .select()
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId));
    if (!project) return res.status(404).json({ error: "Project not found" });

    if (!project.slug || !project.publishedAt) {
      return res.json({ deployed: false });
    }

    // Fetch actual deployment URL from Vercel
    const headers = { Authorization: `Bearer ${VERCEL_TOKEN}` };
    const teamId = process.env.VERCEL_TEAM_ID;
    const qs = teamId ? `?teamId=${teamId}&limit=1` : "?limit=1";

    try {
      const deploymentsRes = await fetch(
        `https://api.vercel.com/v6/deployments${qs}&projectId=${project.slug}`,
        { headers }
      );
      const deploymentsData = await deploymentsRes.json() as { deployments?: Array<{ url: string; readyState: string }> };
      const latest = deploymentsData.deployments?.[0];
      if (latest?.url && latest.readyState === "READY") {
        return res.json({
          deployed: true,
          url: `https://${latest.url}`,
          slug: project.slug,
          publishedAt: project.publishedAt,
        });
      }
    } catch {
      // Fall back to best-guess URL
    }

    return res.json({
      deployed: true,
      url: `https://${project.slug}.vercel.app`,
      slug: project.slug,
      publishedAt: project.publishedAt,
    });
  } catch (err) {
    return res.status(500).json({ error: "Failed to get deployment info" });
  }
});

export default router;
