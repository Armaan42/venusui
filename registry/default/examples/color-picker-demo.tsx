"use client"

import * as React from "react"

import { ColorPicker } from "@/registry/default/ui/color-picker"

export default function ColorPickerDemo() {
  const [colour, setColour] = React.useState("#22a05a")
  return (
    <div className="flex flex-wrap items-start justify-center gap-8">
      <ColorPicker label="Accent colour" value={colour} onValueChange={setColour} />
      <ColorPicker label="Accent colour" value={colour} onValueChange={setColour} inline />
    </div>
  )
}
