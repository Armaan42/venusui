import { ResizablePanels } from "@/registry/default/ui/resizable-panels"

export default function ResizablePanelsDemo() {
  return (
    <div className="h-80 w-full max-w-3xl overflow-hidden rounded-xl border bg-card text-card-foreground">
      <ResizablePanels defaultSizes={[30, 70]} minSizes={[18, 40]} handleLabels={["Resize the sidebar"]}>
        <div className="h-full bg-muted/40 p-4 text-sm">
          <p className="font-medium">Sidebar</p>
          <p className="mt-1 text-muted-foreground">Drag the divider, or focus it and use the arrow keys.</p>
        </div>
        <ResizablePanels direction="vertical" defaultSizes={[65, 35]} minSizes={20} handleLabels={["Resize the console"]}>
          <div className="h-full p-4 text-sm">
            <p className="font-medium">Editor</p>
            <p className="mt-1 text-muted-foreground">Double-click a divider to reset it.</p>
          </div>
          <div className="h-full bg-zinc-950 p-4 font-mono text-xs text-zinc-300">
            <p>$ npm run dev</p>
            <p className="text-emerald-400">✓ Ready in 1.2s</p>
          </div>
        </ResizablePanels>
      </ResizablePanels>
    </div>
  )
}
