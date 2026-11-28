import Link from "next/link";
import { NewCustomerForm } from "@/components/customers/new-customer-form";

export default function NewCustomerPage() {
  return <div className="mx-auto max-w-3xl space-y-6">
    <div><Link href="/customers" className="text-xs text-[var(--muted)]">← Customers</Link><h1 className="mt-3 text-2xl font-semibold">Add a customer</h1><p className="mt-1 text-sm text-[var(--muted)]">Add a new relationship to your workspace.</p></div>
    <NewCustomerForm />
  </div>;
}
