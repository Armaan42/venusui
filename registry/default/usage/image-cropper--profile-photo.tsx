"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { ImageCropper } from "@/registry/default/ui/image-cropper"

export const meta = {
  title: "Profile photo",
  description: "An image cropper in an account settings page, framing a new profile photo and previewing the result.",
}

// The person and the app are made up.
export default function ProfilePhoto() {
  const [preview, setPreview] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!preview) return
    return () => URL.revokeObjectURL(preview)
  }, [preview])

  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm text-muted-foreground">Settings · Profile</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Profile photo</h1>
        <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,1fr)_14rem]">
          <ImageCropper
            src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=1200&h=1200&fit=crop&auto=format&q=80"
            alt="A woman in a red top laughing at the camera"
            aspects={[{ label: "Square", value: 1 }]}
            maxOutputSize={800}
            onCrop={(blob) => setPreview(URL.createObjectURL(blob))}
          />
          <div>
            <h2 className="text-sm font-medium">Preview</h2>
            <div className="mt-3 flex items-center gap-3">
              <div className="size-20 shrink-0 overflow-hidden rounded-full border bg-muted">
                {preview ? <img src={preview} alt="Your new profile photo" className="size-full object-cover" /> : null}
              </div>
              <div className="text-sm">
                <p className="font-medium">Elena Marsh</p>
                <p className="text-muted-foreground">Product designer</p>
              </div>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Shown on your profile, in comments and on shared boards.</p>
            <Button className="mt-4" disabled={!preview}>
              Save photo
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
