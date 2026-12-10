import { JigsawPuzzle } from "@/registry/default/ui/jigsaw-puzzle"

export default function JigsawPuzzleDemo() {
  return (
    <div className="w-full max-w-2xl">
      <JigsawPuzzle
        src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=900&fit=crop&auto=format&q=80"
        alt="Snowy peaks above a sea of cloud"
      />
    </div>
  )
}
