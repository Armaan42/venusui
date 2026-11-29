import { VideoText } from "@/registry/default/ui/video-text"

export default function VideoTextDemo() {
  return (
    <VideoText
      src="/media/venusui-loop.webm"
      className="w-full max-w-4xl text-center text-[22vw] leading-[0.85] font-black tracking-tighter sm:text-[11rem]"
    >
      MOTION
    </VideoText>
  )
}
