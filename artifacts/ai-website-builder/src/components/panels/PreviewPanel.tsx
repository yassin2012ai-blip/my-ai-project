import { useEffect, useRef, useState } from "react";
import { Globe, ExternalLink, Download } from "lucide-react";
import { useBuilderStore } from "../../store/use-builder-store";
import { useProject } from "../../hooks/use-projects";

function buildSrcDoc(files: { name: string; content: string }[]): string {
  const htmlFile = files.find((f) => f.name.endsWith(".html"))?.content ?? "<h1>Hello World</h1><p>Start editing to see changes.</p>";
  const cssFiles = files.filter((f) => f.name.endsWith(".css")).map((f) => f.content).join("\n");
  const jsFiles = files.filter((f) => f.name.endsWith(".js")).map((f) => f.content).join("\n");

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      body { margin: 0; font-family: system-ui, sans-serif; }
      ${cssFiles}
    </style>
  </head>
  <body>
    ${htmlFile}
    <script>
      try { ${jsFiles} } catch (e) { console.error("Preview Script Error:", e); }
    </script>
  </body>
</html>`;
}

export function PreviewPanel() {
  const { activeProjectId, previewRefreshKey } = useBuilderStore();
  const { data: project } = useProject(activeProjectId);
  const [srcDoc, setSrcDoc] = useState("");
  const [publishMsg, setPublishMsg] = useState("");
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!project?.files) return;
    setSrcDoc(buildSrcDoc(project.files));
  }, [project?.files, previewRefreshKey]);

  const handlePublish = () => {
    if (!srcDoc) return;
    if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    const blob = new Blob([srcDoc], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    blobUrlRef.current = url;
    const win = window.open(url, "_blank", "noopener,noreferrer");
    if (!win) {
      setPublishMsg("Popup blocked — allow popups for this site.");
      setTimeout(() => setPublishMsg(""), 4000);
    } else {
      setPublishMsg("Opened in new tab!");
      setTimeout(() => setPublishMsg(""), 2500);
    }
  };

  const handleDownload = () => {
    if (!srcDoc || !project) return;
    const blob = new Blob([srcDoc], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.name.replace(/\s+/g, "-").toLowerCase()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!activeProjectId) {
    return (
      <div className="h-full bg-[#1e1e1e] flex items-center justify-center text-gray-500 text-sm">
        No project selected
      </div>
    );
  }

  return (
    <div className="h-full bg-[#1e1e1e] flex flex-col min-w-0">
      {/* Header */}
      <div className="h-[35px] shrink-0 bg-[#252526] border-b border-[#3e3e42] flex items-center justify-between px-3">
        <div className="flex items-center gap-2">
          <Globe className="h-3.5 w-3.5 text-gray-400" />
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Preview</span>
        </div>
        <div className="flex items-center gap-1">
          {publishMsg && (
            <span className="text-xs text-green-400 mr-2">{publishMsg}</span>
          )}
          <button
            onClick={handleDownload}
            disabled={!srcDoc}
            title="Download HTML"
            className="flex items-center gap-1 px-2 py-1 text-xs text-gray-400 hover:text-white hover:bg-[#3e3e42] rounded transition disabled:opacity-30"
          >
            <Download className="h-3 w-3" />
            <span className="hidden sm:block">Export</span>
          </button>
          <button
            onClick={handlePublish}
            disabled={!srcDoc}
            title="Open in new tab"
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#007acc] text-white hover:bg-[#005fa3] rounded transition disabled:opacity-30"
          >
            <ExternalLink className="h-3 w-3" />
            <span>Publish</span>
          </button>
        </div>
      </div>

      {/* iframe */}
      <div className="flex-1 bg-white relative">
        {srcDoc ? (
          <iframe
            srcDoc={srcDoc}
            className="absolute inset-0 w-full h-full border-none"
            title="Live Preview"
            sandbox="allow-scripts allow-same-origin allow-forms"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm">
            Loading preview…
          </div>
        )}
      </div>
    </div>
  );
}
