import { OnboardingChecklist } from "@/registry/default/ui/onboarding-checklist"

export default function OnboardingChecklistDemo() {
  return (
    <div className="w-full max-w-md">
      <OnboardingChecklist
        title="Set up your shop"
        defaultCompleted={["account"]}
        steps={[
          { id: "account", title: "Create your account", description: "Your login and the name customers will see." },
          {
            id: "product",
            title: "Add your first product",
            description: "A name, a price and at least one photo.",
            action: { label: "Add product" },
          },
          {
            id: "payments",
            title: "Turn on payments",
            description: "Connect a bank account so you can get paid.",
            action: { label: "Connect bank" },
          },
          {
            id: "domain",
            title: "Choose a web address",
            description: "Use a free address now; you can bring your own later.",
            action: { label: "Pick an address" },
          },
        ]}
      />
    </div>
  )
}
