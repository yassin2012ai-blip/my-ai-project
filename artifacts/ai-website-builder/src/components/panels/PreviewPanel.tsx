import { useEffect, useState } from "react";
import { Globe } from "lucide-react";
import { useBuilderStore } from "../../store/use-builder-store";
import { useProject } from "../../hooks/use-projects";

export function PreviewPanel() {
  const { activeProjectId, previewRefreshKey } = useBuilderStore();
  const { data: project } = useProject(activeProjectId);
  const [srcDoc, setSrcDoc] = useState("");

  useEffect(() => {
    if (!project) return;

    const files = project.files;
    const htmlFile = files.find(f => f.name.endsWith('.html'))?.content || '<h1>Hello World</h1><p>Start editing to see changes.</p>';
    const cssFiles = files.filter(f => f.name.endsWith('.css')).map(f => f.content).join('\n');
    const jsFiles = files.filter(f => f.name.endsWith('.js')).map(f => f.content).join('\n');

    const combinedHtml = `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <style>
            /* Base reset for preview */
            body { margin: 0; font-family: system-ui, sans-serif; }
            ${cssFiles}
          </style>
        </head>
        <body>
          ${htmlFile}
          <script>
            try {
              ${jsFiles}
            } catch (e) {
              console.error("Preview Script Error:", e);
            }
          </script>
        </body>
      </html>
    `;
    setSrcDoc(combinedHtml);
  }, [project?.files, previewRefreshKey]);

  if (!activeProjectId) {
    return <div className="h-full bg-background border-r border-border flex items-center justify-center text-muted-foreground">Preview</div>;
  }

  return (
    <div className="h-full bg-background border-r border-border flex flex-col min-w-0">
      <div className="h-[35px] shrink-0 bg-card border-b border-border flex items-center px-4">
        <Globe className="h-4 w-4 mr-2 text-muted-foreground" />
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Preview</span>
      </div>
      <div className="flex-1 bg-white relative">
        <iframe
          srcDoc={srcDoc}
          className="absolute inset-0 w-full h-full border-none"
          title="Live Preview"
          sandbox="allow-scripts allow-same-origin"
        />
      </div>
    </div>
  );
}
