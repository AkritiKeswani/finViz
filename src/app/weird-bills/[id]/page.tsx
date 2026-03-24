import Link from "next/link";
import { notFound } from "next/navigation";
import { requireVerifiedUser } from "@/lib/require-verified-user";
import { supabase } from "@/lib/supabase";

type PageProps = {
  params: Promise<{ id: string }>;
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default async function WeirdBillDetailPage({ params }: PageProps) {
  const user = await requireVerifiedUser();
  const { id } = await params;

  const { data } = await supabase
    .from("weird_bills")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!data) {
    notFound();
  }

  return (
    <main className="mx-auto w-full max-w-3xl space-y-4 px-4 py-8">
      <Link href="/dashboard" className="text-sm text-zinc-600 hover:underline">
        Back to dashboard
      </Link>

      <section className="rounded-lg border border-zinc-200 bg-white p-6">
        <h1 className="text-2xl font-bold tracking-tight">{data.title}</h1>
        <p className="mt-1 text-zinc-600">
          {formatCurrency(data.total_amount)} - due {data.due_date}
        </p>

        <dl className="mt-6 space-y-2 text-sm">
          <div className="flex justify-between border-b pb-2">
            <dt className="text-zinc-500">Category</dt>
            <dd>{data.category}</dd>
          </div>
          <div className="flex justify-between border-b pb-2">
            <dt className="text-zinc-500">Status</dt>
            <dd>{data.status}</dd>
          </div>
          <div className="flex justify-between border-b pb-2">
            <dt className="text-zinc-500">Source</dt>
            <dd>{data.source}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-zinc-500">Notes</dt>
            <dd>{data.notes || "No notes"}</dd>
          </div>
        </dl>
      </section>
    </main>
  );
}
