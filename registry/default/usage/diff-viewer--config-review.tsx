import { Button } from "@/components/ui/button"
import { DiffViewer } from "@/registry/default/ui/diff-viewer"

export const meta = {
  title: "Config change review",
  description: "A diff viewer on a deploy tool's approval page, showing what changes in a service's settings before it goes live.",
}

// The service and the change are made up.
const before = `service: billing-worker
replicas: 2
image: registry.internal/billing-worker:4.12.0
resources:
  cpu: 500m
  memory: 512Mi
env:
  QUEUE_URL: amqp://queue.internal/billing
  RETRY_LIMIT: "3"
  LOG_LEVEL: info
healthcheck:
  path: /healthz
  interval: 30s`

const after = `service: billing-worker
replicas: 4
image: registry.internal/billing-worker:4.13.1
resources:
  cpu: 500m
  memory: 1Gi
env:
  QUEUE_URL: amqp://queue.internal/billing
  RETRY_LIMIT: "5"
  RETRY_BACKOFF: exponential
  LOG_LEVEL: info
healthcheck:
  path: /healthz
  interval: 30s`

export default function ConfigReview() {
  return (
    <div className="min-h-svh bg-muted/40 px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm text-muted-foreground">Deploy request #418 · requested by Hana Sato</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Scale up the billing worker</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Month-end invoices back up the queue. This doubles the workers, gives each more memory and retries failed charges more patiently.
        </p>
        <DiffViewer className="mt-6 bg-card" fileName="deploy/billing-worker.yaml" oldValue={before} newValue={after} />
        <div className="mt-4 flex flex-wrap gap-2">
          <Button>Approve and deploy</Button>
          <Button variant="outline">Request changes</Button>
        </div>
      </div>
    </div>
  )
}
