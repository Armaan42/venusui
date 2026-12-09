import { FunnelChart } from "@/registry/default/ui/funnel-chart"

export const meta = {
  title: "Checkout drop-off",
  description: "A small coffee roaster's shop report showing where visitors leave between a product page and payment.",
}

// The shop and its numbers are made up.
export default function CheckoutFunnel() {
  return (
    <div className="min-h-svh bg-background px-4 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-3xl">
        <p className="text-sm text-muted-foreground">Fernhill Coffee · Shop report · Last 30 days</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Checkout</h1>
        <div className="mt-6 rounded-xl border bg-card p-5 text-card-foreground">
          <FunnelChart
            label="Visitors from product page to payment, last 30 days"
            color="#00a888"
            steps={[
              { label: "Viewed a coffee", value: 48210 },
              { label: "Added to bag", value: 9860 },
              { label: "Started checkout", value: 4120 },
              { label: "Entered delivery details", value: 3370 },
              { label: "Paid", value: 2904 },
            ]}
          />
        </div>
        <h2 className="mt-8 font-semibold tracking-tight">What changed</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Fewer people leave at delivery since free shipping over £30 went live on 18 November. The biggest drop is still from bag to
          checkout; a reminder email for abandoned bags is next.
        </p>
      </div>
    </div>
  )
}
