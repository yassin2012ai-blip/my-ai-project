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
    .slice(0, 60);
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
  if (!res.ok) throw new Error(`GitHub ${method} ${path} failed: ${JSON.stringify(data)}`);
  return data;
}

async function getOrCreateRepo(repoName: string): Promise<{ fullName: string; cloneUrl: string }> {
  try {
    const repo = await githubRequest(`/repos/${await getGithubUsername()}/${repoName}`, "GET") as { full_name: string; clone_url: string };
    return { fullName: repo.full_name, cloneUrl: repo.clone_url };
  } catch {
    const created = await githubRequest("/user/repos", "POST", {
      name: repoName,
      private: false,
      auto_init: false,
      description: "Deployed via AI Website Builder",
    }) as { full_name: string; clone_url: string };
    await new Promise((r) => setTimeout(r, 1500));
    return { fullName: created.full_name, cloneUrl: created.clone_url };
  }
}

let _cachedUsername: string | null = null;
async function getGithubUsername(): Promise<string> {
  if (_cachedUsername) return _cachedUsername;
  const user = await githubRequest("/user", "GET") as { login: string };
  _cachedUsername = user.login;
  return _cachedUsername;
}

async function pushFilesToRepo(
  repoFullName: string,
  files: { name: string; content: string }[]
) {
  const [owner, repo] = repoFullName.split("/");

  let treeSha: string;
  let parentSha: string | undefined;

  try {
    const ref = await githubRequest(`/repos/${owner}/${repo}/git/refs/heads/main`, "GET") as { object: { sha: string } };
    parentSha = ref.object.sha;
    const commit = await githubRequest(`/repos/${owner}/${repo}/git/commits/${parentSha}`, "GET") as { tree: { sha: string } };
    treeSha = commit.tree.sha;
  } catch {
    treeSha = "";
    parentSha = undefined;
  }

  const blobs = await Promise.all(
    files.map(async (f) => {
      const blob = await githubRequest(`/repos/${owner}/${repo}/git/blobs`, "POST", {
        content: f.content,
        encoding: "utf-8",
      }) as { sha: string };
      return { path: f.name, mode: "100644", type: "blob", sha: blob.sha };
    })
  );

  const treePayload: Record<string, unknown> = { tree: blobs };
  if (treeSha) treePayload.base_tree = treeSha;

  const tree = await githubRequest(`/repos/${owner}/${repo}/git/trees`, "POST", treePayload) as { sha: string };

  const commitPayload: Record<string, unknown> = {
    message: "Deploy via AI Website Builder",
    tree: tree.sha,
  };
  if (parentSha) commitPayload.parents = [parentSha];

  const newCommit = await githubRequest(`/repos/${owner}/${repo}/git/commits`, "POST", commitPayload) as { sha: string };

  if (parentSha) {
    await githubRequest(`/repos/${owner}/${repo}/git/refs/heads/main`, "PATCH", {
      sha: newCommit.sha,
      force: true,
    });
  } else {
    await githubRequest(`/repos/${owner}/${repo}/git/refs`, "POST", {
      ref: "refs/heads/main",
      sha: newCommit.sha,
    });
  }
}

async function deployToVercel(
  repoFullName: string,
  projectSlug: string,
  files: { name: string; content: string }[]
): Promise<string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${VERCEL_TOKEN}`,
    "Content-Type": "application/json",
  };

  const teamId = process.env.VERCEL_TEAM_ID;
  const qs = teamId ? `?teamId=${teamId}` : "";

  const vercelFiles = files.map((f) => ({
    file: f.name,
    data: f.content,
    encoding: "utf-8",
  }));

  const deployPayload: Record<string, unknown> = {
    name: projectSlug,
    files: vercelFiles,
    projectSettings: {
      framework: null,
      outputDirectory: "./",
    },
  };

  if (repoFullName) {
    deployPayload.gitSource = {
      type: "github",
      repo: repoFullName,
      ref: "main",
    };
  }

  const deployRes = await fetch(`https://api.vercel.com/v13/deployments${qs}`, {
    method: "POST",
    headers,
    body: JSON.stringify(deployPayload),
  });

  const deployData = await deployRes.json() as Record<string, unknown>;
  if (!deployRes.ok) {
    throw new Error(`Vercel deploy failed: ${JSON.stringify(deployData)}`);
  }

  const deploymentId = deployData.id as string;
  const deploymentUrl = (deployData.url as string) || `${projectSlug}.vercel.app`;

  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    const statusRes = await fetch(`https://api.vercel.com/v13/deployments/${deploymentId}${qs}`, { headers });
    const statusData = await statusRes.json() as { readyState?: string; url?: string };
    if (statusData.readyState === "READY") {
      return `https://${statusData.url || deploymentUrl}`;
    }
    if (statusData.readyState === "ERROR" || statusData.readyState === "CANCELED") {
      throw new Error(`Vercel deployment ${statusData.readyState}`);
    }
  }

  return `https://${deploymentUrl}`;
}

router.post("/projects/:id/deploy", async (req, res) => {
  if (!GITHUB_TOKEN || !VERCEL_TOKEN) {
    return res.status(500).json({ error: "GITHUB_TOKEN and VERCEL_TOKEN environment variables must be set." });
  }

  let step = "loading project";
  try {
    const projectId = parseInt(req.params.id);

    step = "loading project";
    const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
    if (!project) return res.status(404).json({ error: "Project not found" });

    const files = await db.select().from(projectFilesTable).where(eq(projectFilesTable.projectId, projectId));
    if (!files.length) return res.status(400).json({ error: "Project has no files to deploy" });

    const slug = project.slug || `ai-builder-${toSlug(project.name)}-${projectId}`;
    const filePayload = files.map((f) => ({ name: f.name, content: f.content }));

    step = "creating GitHub repo";
    const { fullName } = await getOrCreateRepo(slug);

    step = "pushing files to GitHub";
    await pushFilesToRepo(fullName, filePayload);

    step = "deploying to Vercel";
    const liveUrl = await deployToVercel(fullName, slug, filePayload);

    step = "saving deployment info";
    await db
      .update(projectsTable)
      .set({ slug, publishedAt: new Date(), updatedAt: new Date() })
      .where(eq(projectsTable.id, projectId));

    return res.json({ url: liveUrl, slug, repoName: fullName });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`Deploy failed at step "${step}":`, msg);
    return res.status(500).json({ error: `Deploy failed at step "${step}": ${msg}` });
  }
});

router.get("/projects/:id/deployment", async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
    if (!project) return res.status(404).json({ error: "Project not found" });

    if (!project.slug || !project.publishedAt) {
      return res.json({ deployed: false });
    }

    const slug = project.slug;
    const url = `https://${slug}.vercel.app`;
    return res.json({ deployed: true, url, slug, publishedAt: project.publishedAt });
  } catch (err) {
    return res.status(500).json({ error: "Failed to get deployment info" });
  }
});

export default router;
