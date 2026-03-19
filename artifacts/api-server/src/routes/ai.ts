import { Router, type IRouter } from "express";
import { AiChatBody } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

router.post("/ai/chat", async (req, res) => {
  try {
    const body = AiChatBody.parse(req.body);

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    const filesContext = body.files && body.files.length > 0
      ? `\n\nCurrent project files:\n${body.files.map(f => `\n--- ${f.name} (${f.language}) ---\n${f.content}`).join("\n")}`
      : "";

    const activeFileContext = body.activeFile
      ? `\n\nCurrently active/selected file: ${body.activeFile}`
      : "";

    const systemPrompt = `You are an expert web developer AI assistant built into a code editor. You help users build websites with HTML, CSS, and JavaScript.

When you provide code changes, format them in a specific way so they can be applied automatically:
- To create or update a file, include a JSON block like this on its own line:
  \`\`\`file-edit
  {"name": "filename.html", "content": "...full file content..."}
  \`\`\`

You can update multiple files in one response. Always provide the COMPLETE file content when editing.
Be concise but thorough. Explain what you're doing briefly, then provide the code.
${filesContext}${activeFileContext}`;

    const stream = await openai.chat.completions.create({
      model: "gpt-5.3-codex",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: body.message },
      ],
      stream: true,
    });

    let fullResponse = "";
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        fullResponse += content;
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    const fileEditRegex = /```file-edit\s*\n([\s\S]*?)```/g;
    let match;
    while ((match = fileEditRegex.exec(fullResponse)) !== null) {
      try {
        const editData = JSON.parse(match[1].trim());
        if (editData.name && editData.content !== undefined) {
          res.write(`data: ${JSON.stringify({ fileEdit: { name: editData.name, content: editData.content } })}\n\n`);
        }
      } catch {
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (e) {
    const msg = e instanceof Error ? e.message : "AI error";
    res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
    res.end();
  }
});

export default router;
