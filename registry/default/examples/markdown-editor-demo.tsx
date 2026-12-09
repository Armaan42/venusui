import { MarkdownEditor } from "@/registry/default/ui/markdown-editor"

export default function MarkdownEditorDemo() {
  return (
    <div className="w-full max-w-2xl">
      <MarkdownEditor
        label="Meeting notes"
        defaultValue={`## Friday catch-up

- Shipping the **new invoices** page on Tuesday
- Sam is checking the \`export.csv\` bug
- Next review: [planning doc](https://example.com/plan)`}
      />
    </div>
  )
}
