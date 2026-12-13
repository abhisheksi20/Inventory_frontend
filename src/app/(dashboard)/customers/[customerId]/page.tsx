import { Suspense } from "react";

import { CustomerEditor } from "@/features/billing/components/customer-editor";
import { FormSkeleton } from "@/components/ui/skeleton";

export default function EditCustomerPage({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  return (
    <main className="px-6 py-8">
      <Suspense fallback={<FormSkeleton fields={5} label="Loading customer" />}>
        <ResolvedCustomer params={params} />
      </Suspense>
    </main>
  );
}

async function ResolvedCustomer({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  const { customerId } = await params;
  return <CustomerEditor customerId={customerId} />;
}