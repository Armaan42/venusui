import { DiffViewer } from "@/registry/default/ui/diff-viewer"

const before = `{
  "name": "orchard-api",
  "port": 8080,
  "database": {
    "host": "db.internal",
    "pool": 10,
    "timeoutMs": 5000
  },
  "cache": {
    "enabled": false
  },
  "logLevel": "info",
  "cors": ["https://orchard.example"],
  "features": {
    "betaCheckout": false,
    "newSearch": true
  }
}`

const after = `{
  "name": "orchard-api",
  "port": 8080,
  "database": {
    "host": "db.internal",
    "pool": 25,
    "timeoutMs": 3000
  },
  "cache": {
    "enabled": true,
    "ttlSeconds": 300
  },
  "logLevel": "info",
  "cors": ["https://orchard.example"],
  "features": {
    "betaCheckout": true,
    "newSearch": true
  }
}`

export default function DiffViewerDemo() {
  return <DiffViewer className="w-full max-w-3xl" fileName="config/production.json" oldValue={before} newValue={after} />
}
