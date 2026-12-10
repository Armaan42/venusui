import { JsonViewer } from "@/registry/default/ui/json-viewer"

// A made-up API response.
const order = {
  id: "ord_7Hk2pQ",
  status: "shipped",
  total: 84.5,
  currency: "GBP",
  paid: true,
  coupon: null,
  customer: { name: "Dana Ito", email: "dana@example.com" },
  items: [
    { sku: "MUG-OAT", name: "Oat mug", quantity: 2, price: 18 },
    { sku: "TEA-GRN", name: "Green tea, 50 bags", quantity: 1, price: 12.5 },
    { sku: "POT-STN", name: "Stoneware teapot", quantity: 1, price: 36 },
  ],
  shipping: { method: "tracked-48", tracking: "PP-4471-0932", address: { city: "Leeds", postcode: "LS1 4AP", country: "GB" } },
}

export default function JsonViewerDemo() {
  return <JsonViewer data={order} label="Order response" defaultExpandDepth={1} className="w-full max-w-xl" />
}
