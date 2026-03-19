import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, projectsTable, projectFilesTable } from "@workspace/db";
import {
  CreateProjectBody,
  UpdateProjectBody,
  CreateProjectFileBody,
  UpdateProjectFileBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

const DEFAULT_FILES = [
  {
    name: "index.html",
    language: "html",
    content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My Website</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="container">
    <h1>Welcome to My Website</h1>
    <p>Start editing to build something amazing!</p>
    <button onclick="greet()">Click Me</button>
  </div>
  <script src="script.js"></script>
</body>
</html>`,
  },
  {
    name: "style.css",
    language: "css",
    content: `* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}

.container {
  text-align: center;
  color: white;
  padding: 2rem;
}

h1 {
  font-size: 3rem;
  margin-bottom: 1rem;
  text-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

p {
  font-size: 1.2rem;
  margin-bottom: 2rem;
  opacity: 0.9;
}

button {
  background: white;
  color: #764ba2;
  border: none;
  padding: 0.8rem 2rem;
  font-size: 1rem;
  border-radius: 50px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  font-weight: 600;
}

button:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(0,0,0,0.2);
}`,
  },
  {
    name: "script.js",
    language: "javascript",
    content: `function greet() {
  const messages = [
    'Hello, World!',
    'Keep building!',
    'You got this!',
    'Amazing work!'
  ];
  const msg = messages[Math.floor(Math.random() * messages.length)];
  alert(msg);
}

document.addEventListener('DOMContentLoaded', () => {
  console.log('Website loaded successfully!');
});`,
  },
];

router.get("/projects", async (_req, res) => {
  try {
    const projects = await db.select().from(projectsTable).orderBy(projectsTable.createdAt);
    res.json(projects);
  } catch (e) {
    res.status(500).json({ error: "Failed to list projects" });
  }
});

router.post("/projects", async (req, res) => {
  try {
    const body = CreateProjectBody.parse(req.body);
    const [project] = await db
      .insert(projectsTable)
      .values({ name: body.name, description: body.description ?? null })
      .returning();

    for (const file of DEFAULT_FILES) {
      await db.insert(projectFilesTable).values({
        projectId: project.id,
        name: file.name,
        language: file.language,
        content: file.content,
      });
    }

    res.status(201).json(project);
  } catch (e) {
    res.status(400).json({ error: "Failed to create project" });
  }
});

router.get("/projects/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, id));
    if (!project) return res.status(404).json({ error: "Project not found" });

    const files = await db.select().from(projectFilesTable).where(eq(projectFilesTable.projectId, id));
    res.json({ ...project, files });
  } catch (e) {
    res.status(500).json({ error: "Failed to get project" });
  }
});

router.put("/projects/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = UpdateProjectBody.parse(req.body);
    const [project] = await db
      .update(projectsTable)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(projectsTable.id, id))
      .returning();
    if (!project) return res.status(404).json({ error: "Project not found" });
    res.json(project);
  } catch (e) {
    res.status(400).json({ error: "Failed to update project" });
  }
});

router.delete("/projects/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(projectsTable).where(eq(projectsTable.id, id));
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: "Failed to delete project" });
  }
});

router.get("/projects/:id/files", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const files = await db.select().from(projectFilesTable).where(eq(projectFilesTable.projectId, id));
    res.json(files);
  } catch (e) {
    res.status(500).json({ error: "Failed to list files" });
  }
});

router.post("/projects/:id/files", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const body = CreateProjectFileBody.parse(req.body);
    const [file] = await db
      .insert(projectFilesTable)
      .values({ projectId: id, name: body.name, language: body.language, content: body.content ?? "" })
      .returning();
    res.status(201).json(file);
  } catch (e) {
    res.status(400).json({ error: "Failed to create file" });
  }
});

router.get("/projects/:id/files/:fileId", async (req, res) => {
  try {
    const fileId = parseInt(req.params.fileId);
    const [file] = await db.select().from(projectFilesTable).where(eq(projectFilesTable.id, fileId));
    if (!file) return res.status(404).json({ error: "File not found" });
    res.json(file);
  } catch (e) {
    res.status(500).json({ error: "Failed to get file" });
  }
});

router.put("/projects/:id/files/:fileId", async (req, res) => {
  try {
    const fileId = parseInt(req.params.fileId);
    const body = UpdateProjectFileBody.parse(req.body);
    const [file] = await db
      .update(projectFilesTable)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(projectFilesTable.id, fileId))
      .returning();
    if (!file) return res.status(404).json({ error: "File not found" });
    res.json(file);
  } catch (e) {
    res.status(400).json({ error: "Failed to update file" });
  }
});

router.delete("/projects/:id/files/:fileId", async (req, res) => {
  try {
    const fileId = parseInt(req.params.fileId);
    await db.delete(projectFilesTable).where(eq(projectFilesTable.id, fileId));
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: "Failed to delete file" });
  }
});

export default router;
