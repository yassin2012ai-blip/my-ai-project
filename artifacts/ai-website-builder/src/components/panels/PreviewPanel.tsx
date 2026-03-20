import { useEffect, useRef, useState } from "react";
import { Globe, Download, Rocket, CheckCircle2, AlertCircle, Loader2, ExternalLink } from "lucide-react";
import { useBuilderStore } from "../../store/use-builder-store";
import { useProject } from "../../hooks/use-projects";
import { useDeployProject, useDeployment } from "../../hooks/use-deploy";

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
  const blobUrlRef = useRef<string | null>(null);

  const deploy = useDeployProject();
  const { data: deployment, refetch: refetchDeployment } = useDeployment(activeProjectId);
  const [deployError, setDeployError] = useState("");
  const [showLiveUrl, setShowLiveUrl] = useState(false);

  useEffect(() => {
    if (!project?.files) return;
    setSrcDoc(buildSrcDoc(project.files));
  }, [project?.files, previewRefreshKey]);

  const handleDeploy = async () => {
    if (!activeProjectId) return;
    setDeployError("");
    setShowLiveUrl(false);
    try {
      await deploy.mutateAsync(activeProjectId);
      await refetchDeployment();
      setShowLiveUrl(true);
    } catch (err) {
      setDeployError(err instanceof Error ? err.message : "Deployment failed");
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

  const isDeploying = deploy.isPending;
  const isDeployed = deployment?.deployed && deployment.url;

  return (
    <div className="h-full bg-[#1e1e1e] flex flex-col min-w-0">
      {/* Header */}
      <div className="h-[35px] shrink-0 bg-[#252526] border-b border-[#3e3e42] flex items-center justify-between px-3 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Globe className="h-3.5 w-3.5 text-gray-400 shrink-0" />
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Preview</span>
          {isDeployed && (
            <a
              href={deployment!.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-green-400 hover:text-green-300 truncate"
            >
              <CheckCircle2 className="w-3 h-3 shrink-0" />
              <span className="hidden sm:block truncate">{deployment!.url!.replace("https://", "")}</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {deployError && (
            <div className="flex items-center gap-1 text-xs text-red-400 max-w-[160px]">
              <AlertCircle className="w-3 h-3 shrink-0" />
              <span className="truncate" title={deployError}>Failed</span>
            </div>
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

          {isDeploying ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#007acc]/20 text-[#007acc] rounded">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Deploying…</span>
            </div>
          ) : (
            <button
              onClick={handleDeploy}
              disabled={!srcDoc || isDeploying}
              title={isDeployed ? "Redeploy to Vercel" : "Deploy to Vercel"}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#007acc] text-white hover:bg-[#005fa3] rounded transition disabled:opacity-30"
            >
              <Rocket className="h-3 w-3" />
              <span>{isDeployed ? "Redeploy" : "Deploy"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Deploy success banner */}
      {showLiveUrl && isDeployed && (
        <div className="shrink-0 bg-green-500/10 border-b border-green-500/20 px-3 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
            <span className="text-xs text-green-300 font-medium">Live at</span>
            <a
              href={deployment!.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-green-400 hover:underline truncate font-mono"
            >
              {deployment!.url}
            </a>
          </div>
          <button onClick={() => setShowLiveUrl(false)} className="text-gray-500 hover:text-white text-xs shrink-0">✕</button>
        </div>
      )}

      {/* Deploy error banner */}
      {deployError && (
        <div className="shrink-0 bg-red-500/10 border-b border-red-500/20 px-3 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span className="text-xs text-red-300 truncate">{deployError}</span>
          </div>
          <button onClick={() => setDeployError("")} className="text-gray-500 hover:text-white text-xs shrink-0">✕</button>
        </div>
      )}

      {/* Deploy progress steps */}
      {isDeploying && (
        <div className="shrink-0 bg-[#007acc]/5 border-b border-[#007acc]/20 px-3 py-2">
          <div className="flex items-center gap-2 text-xs text-[#007acc]">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Creating GitHub repo → Pushing files → Deploying to Vercel… (~30s)</span>
          </div>
        </div>
      )}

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
          <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm bg-[#1e1e1e]">
            Loading preview…
          </div>
        )}
      </div>
    </div>
  );
}
