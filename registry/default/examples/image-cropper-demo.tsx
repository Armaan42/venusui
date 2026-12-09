import { ImageCropper } from "@/registry/default/ui/image-cropper"

export default function ImageCropperDemo() {
  return (
    <ImageCropper
      className="w-full max-w-md"
      src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=1200&h=1200&fit=crop&auto=format&q=80"
      alt="A woman in a red top laughing at the camera"
    />
  )
}
