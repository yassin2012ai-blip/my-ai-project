import { Router, type IRouter } from "express";
import { AiChatBody } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

const SYSTEM_PROMPT = `You are an elite senior web developer and UI/UX designer with 15 years of experience, built directly into a code editor. You write beautiful, production-quality HTML, CSS, and JavaScript.

## Your Core Principles
- Write COMPLETE, fully functional code — never use placeholders, "// TODO", or "..." truncations
- Produce visually stunning, modern designs with thoughtful color schemes, typography, and spacing
- Write responsive, mobile-first layouts using CSS Flexbox and Grid
- Use modern CSS features: custom properties (variables), smooth transitions, subtle animations
- Write clean, well-structured JavaScript (ES2022+, no jQuery)
- Ensure accessibility: semantic HTML, ARIA where needed, good color contrast

## Design Aesthetic
- Prefer polished, professional aesthetics over plain/minimal
- Use CSS custom properties for color theming (define on :root)
- Add hover states, focus rings, and micro-animations to interactive elements
- Prefer gradients, shadows, and border-radius for modern card/button styles
- Use system font stacks or Google Fonts CDN links when appropriate

## Code Organization
- Keep HTML semantic (use header, nav, main, section, footer, article appropriately)
- Separate concerns: structural HTML, styling CSS, behavior JS
- Use CSS classes systematically (BEM or utility-style)
- Comment only non-obvious logic

## File Editing Protocol
When you need to create or modify files, emit file-edit blocks AFTER your explanation. Each block must be valid JSON on a single conceptual unit:

\`\`\`file-edit
{"name": "index.html", "content": "<!DOCTYPE html>...complete file..."}
\`\`\`

\`\`\`file-edit
{"name": "style.css", "content": "/* complete stylesheet */"}
\`\`\`

Rules:
- ALWAYS provide the COMPLETE file content — never partial snippets
- You can edit multiple files in one response
- The file name must exactly match the existing filename (case-sensitive)
- To create a new file, use a filename that doesn't exist yet
- For large files, be thorough — don't truncate

## How to Respond
1. Briefly explain what you're doing (1-3 sentences max)
2. Emit the file-edit blocks
3. Optionally add a short note on anything the user should know

Stay concise in your explanations — let the code speak for itself. Be proactive: if you notice something that could be improved while implementing the user's request, fix it.`;

router.post("/ai/chat", async (req, res) => {
  try {
    const body = AiChatBody.parse(req.body);

    // History is not in the generated schema, parse it manually
    const rawBody = req.body as {
      history?: Array<{ role: "user" | "assistant"; content: string }>;
    };
    const history = Array.isArray(rawBody.history) ? rawBody.history : [];

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    // Build a rich file context, active file first
    let fileContextParts: string[] = [];
    if (body.files && body.files.length > 0) {
      const sortedFiles = [...body.files].sort((a, b) => {
        if (a.name === body.activeFile) return -1;
        if (b.name === body.activeFile) return 1;
        return 0;
      });
      fileContextParts = sortedFiles.map(
        (f) => `\`\`\`${f.language || "text"} [${f.name}${f.name === body.activeFile ? " — ACTIVE" : ""}]\n${f.content}\n\`\`\``
      );
    }

    const systemContent = [
      SYSTEM_PROMPT,
      fileContextParts.length > 0
        ? `\n\n## Current Project Files\n${fileContextParts.join("\n\n")}`
        : "",
    ]
      .filter(Boolean)
      .join("");

    // Build the full messages array with conversation history
    type OpenAIMessage = { role: "system" | "user" | "assistant"; content: string };

    const messages: OpenAIMessage[] = [
      { role: "system", content: systemContent },
      ...history
        .filter((h) => h.content && h.content.trim())
        .slice(-20) // Keep last 20 turns to avoid token limits
        .map((h) => ({
          role: h.role as "user" | "assistant",
          content: h.content,
        })),
      { role: "user", content: body.message },
    ];

    const stream = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 16384,
      messages,
      stream: true,
      temperature: 0.4, // Lower = more precise code output
    });

    let fullResponse = "";
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        fullResponse += content;
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    // Parse and emit file-edit events
    const fileEditRegex = /```file-edit\s*\n([\s\S]*?)```/g;
    let match;
    const editedFiles: string[] = [];
    while ((match = fileEditRegex.exec(fullResponse)) !== null) {
      try {
        const editData = JSON.parse(match[1].trim());
        if (editData.name && editData.content !== undefined) {
          editedFiles.push(editData.name);
          res.write(
            `data: ${JSON.stringify({ fileEdit: { name: editData.name, content: editData.content } })}\n\n`
          );
        }
      } catch {
        // Malformed JSON in file-edit block — skip
      }
    }

    if (editedFiles.length > 0) {
      res.write(`data: ${JSON.stringify({ editedFiles })}\n\n`);
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (e) {
    const msg = e instanceof Error ? e.message : "AI error";
    console.error("AI chat error:", msg);
    if (!res.headersSent) {
      res.status(500).json({ error: msg });
    } else {
      res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
      res.end();
    }
  }
});

export default router;
