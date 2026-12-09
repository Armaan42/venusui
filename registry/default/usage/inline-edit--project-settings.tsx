import { InlineEdit } from "@/registry/default/ui/inline-edit"

export const meta = {
  title: "Project settings",
  description: "Inline edit fields on a project's settings page, so the name, description and link can be changed in place.",
}

// The project is made up.
export default function ProjectSettings() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-2xl">
        <p className="text-sm text-muted-foreground">Projects · Settings</p>
        <InlineEdit
          className="mt-1"
          label="Project name"
          defaultValue="Spring catalogue 2027"
          maxLength={60}
          textClassName="text-2xl font-semibold tracking-tight"
          validate={(v) => (v.trim() ? null : "Give the project a name.")}
        />
        <dl className="mt-8 divide-y rounded-xl border">
          <div className="grid gap-1 p-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
            <dt className="pt-1.5 text-sm text-muted-foreground">Description</dt>
            <dd>
              <InlineEdit
                label="Description"
                multiline
                maxLength={280}
                defaultValue="Product shots and copy for the spring range: 42 items across linen, ceramics and outdoor."
                textClassName="text-sm"
              />
            </dd>
          </div>
          <div className="grid gap-1 p-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
            <dt className="pt-1.5 text-sm text-muted-foreground">Short link</dt>
            <dd>
              <InlineEdit
                label="Short link"
                defaultValue="spring-27"
                maxLength={32}
                textClassName="font-mono text-sm"
                validate={(v) => (/^[a-z0-9-]+$/.test(v) ? null : "Use lowercase letters, numbers and hyphens.")}
              />
            </dd>
          </div>
          <div className="grid gap-1 p-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
            <dt className="pt-1.5 text-sm text-muted-foreground">Owner</dt>
            <dd>
              <InlineEdit label="Owner" defaultValue="Marta Lindqvist" maxLength={60} textClassName="text-sm" />
            </dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
