import { InlineEdit } from "@/registry/default/ui/inline-edit"

export default function InlineEditDemo() {
  return (
    <div className="w-full max-w-md space-y-4 rounded-xl border bg-card p-5 text-card-foreground">
      <InlineEdit
        label="Project name"
        defaultValue="Orchard checkout"
        textClassName="text-lg font-semibold"
        maxLength={60}
        validate={(v) => (v.trim() ? null : "Give the project a name.")}
      />
      <InlineEdit
        label="Description"
        multiline
        placeholder="Add a description"
        defaultValue="A faster checkout for the Orchard grocery app, with saved baskets and one-tap reorder."
        textClassName="text-sm text-muted-foreground"
      />
    </div>
  )
}
