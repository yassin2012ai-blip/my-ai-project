import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { TopBar } from "../components/layout/TopBar";
import { FileExplorer } from "../components/panels/FileExplorer";
import { CodeEditor } from "../components/panels/CodeEditor";
import { PreviewPanel } from "../components/panels/PreviewPanel";
import { ChatPanel } from "../components/panels/ChatPanel";

export default function BuilderPage() {
  return (
    <div className="h-screen w-screen flex flex-col bg-background text-foreground overflow-hidden font-sans">
      <TopBar />
      
      <div className="flex-1 flex min-h-0">
        <PanelGroup direction="horizontal">
          
          {/* LEFT: File Explorer */}
          <Panel defaultSize={15} minSize={10} maxSize={30}>
            <FileExplorer />
          </Panel>
          
          <PanelResizeHandle />
          
          {/* CENTER: Editor & Preview */}
          <Panel defaultSize={60} minSize={30}>
            <PanelGroup direction="horizontal">
              {/* CENTER-LEFT: Code Editor */}
              <Panel defaultSize={50} minSize={30}>
                <CodeEditor />
              </Panel>
              
              <PanelResizeHandle />
              
              {/* CENTER-RIGHT: Live Preview */}
              <Panel defaultSize={50} minSize={20}>
                <PreviewPanel />
              </Panel>
            </PanelGroup>
          </Panel>
          
          <PanelResizeHandle />
          
          {/* RIGHT: AI Chat */}
          <Panel defaultSize={25} minSize={20} maxSize={40}>
            <ChatPanel />
          </Panel>
          
        </PanelGroup>
      </div>
    </div>
  );
}
