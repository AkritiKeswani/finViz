import { supabase } from "@/lib/supabase";
import { requireVerifiedUser } from "@/lib/require-verified-user";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import Image from "next/image";

type Obligation = {
  id: string;
  title: string;
  amount: number;
  due_date: string;
  status: string;
  category: string;
};

type Debt = {
  id: string;
  name: string;
  current_balance: number;
  monthly_payment_target: number;
  priority_rank: number;
  focus_now: boolean;
  status: string;
};

type WeirdBill = {
  id: string;
  title: string;
  total_amount: number;
  due_date: string;
  status: string;
  category: string;
};

type Goal = {
  id: string;
  title: string;
  description: string | null;
  progress: number | null;
  status: string;
};

function toNumber(value: FormDataEntryValue | null) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function parseCurrency(value: FormDataEntryValue | null) {
  const raw = String(value ?? "").trim();
  const normalized = raw.replace(/[^0-9.-]/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getSignInMethodLabel(user: Awaited<ReturnType<typeof requireVerifiedUser>>) {
  const providers = user.externalAccounts.map((acc) => acc.provider);
  if (providers.some((provider) => provider.includes("google"))) return "Google";
  return "Email + Password";
}

export default async function DashboardPage() {
  const user = await requireVerifiedUser();
  const userId = user.id;
  const firstName = user.firstName?.trim();
  const signInMethod = getSignInMethodLabel(user);

  async function createObligation(formData: FormData) {
    "use server";

    const title = String(formData.get("title") ?? "").trim();
    const amount = parseCurrency(formData.get("amount"));
    const dueDate = String(formData.get("due_date") ?? "").trim();
    const recurrence = String(formData.get("recurrence") ?? "monthly").trim();
    const category = String(formData.get("category") ?? "general").trim();
    const status = String(formData.get("status") ?? "upcoming").trim();
    const notes = String(formData.get("notes") ?? "").trim();

    if (!title || !dueDate || amount <= 0) return;

    await supabase.from("obligations").insert([
      {
        user_id: userId,
        title,
        amount,
        due_date: dueDate,
        recurrence,
        category,
        status,
        notes: notes || null,
      },
    ]);

    revalidatePath("/dashboard");
  }

  async function createDebtPriority(formData: FormData) {
    "use server";

    const name = String(formData.get("name") ?? "").trim();
    const currentBalance = parseCurrency(formData.get("current_balance"));
    const monthlyPaymentTarget = parseCurrency(formData.get("monthly_payment_target"));
    const priorityRank = Math.max(1, Math.trunc(toNumber(formData.get("priority_rank"))));
    const status = String(formData.get("status") ?? "active").trim();
    const notes = String(formData.get("notes") ?? "").trim();
    const focusNow = formData.get("focus_now") === "on";

    if (!name || currentBalance < 0 || monthlyPaymentTarget <= 0) return;

    if (focusNow) {
      await supabase.from("debt_priorities").update({ focus_now: false }).eq("user_id", userId);
    }

    await supabase.from("debt_priorities").insert([
      {
        user_id: userId,
        name,
        current_balance: currentBalance,
        monthly_payment_target: monthlyPaymentTarget,
        priority_rank: priorityRank,
        status,
        notes: notes || null,
        focus_now: focusNow,
      },
    ]);

    revalidatePath("/dashboard");
  }

  async function createWeirdBill(formData: FormData) {
    "use server";

    const title = String(formData.get("title") ?? "").trim();
    const totalAmount = parseCurrency(formData.get("total_amount"));
    const dueDate = String(formData.get("due_date") ?? "").trim();
    const category = String(formData.get("category") ?? "other").trim();
    const status = String(formData.get("status") ?? "due").trim();
    const notes = String(formData.get("notes") ?? "").trim();

    if (!title || !dueDate || totalAmount <= 0) return;

    await supabase.from("weird_bills").insert([
      {
        user_id: userId,
        title,
        total_amount: totalAmount,
        due_date: dueDate,
        category,
        source: "manual",
        status,
        notes: notes || null,
      },
    ]);

    revalidatePath("/dashboard");
  }

  async function setFocusDebt(formData: FormData) {
    "use server";

    const debtId = String(formData.get("debt_id") ?? "").trim();
    if (!debtId) return;

    await supabase.from("debt_priorities").update({ focus_now: false }).eq("user_id", userId);
    await supabase
      .from("debt_priorities")
      .update({ focus_now: true })
      .eq("id", debtId)
      .eq("user_id", userId);

    revalidatePath("/dashboard");
  }

  const [{ data: obligations }, { data: debts }, { data: weirdBills }, { data: goals }] =
    await Promise.all([
      supabase.from("obligations").select("*").eq("user_id", userId).order("due_date", { ascending: true }),
      supabase
        .from("debt_priorities")
        .select("*")
        .eq("user_id", userId)
        .order("priority_rank", { ascending: true }),
      supabase.from("weird_bills").select("*").eq("user_id", userId).order("due_date", { ascending: true }),
      supabase.from("goals").select("*").eq("user_id", userId),
    ]);

  const obligationRows = (obligations ?? []) as Obligation[];
  const debtRows = (debts ?? []) as Debt[];
  const weirdBillRows = (weirdBills ?? []) as WeirdBill[];
  const goalRows = (goals ?? []) as Goal[];

  const now = new Date();
  const weekFromNow = new Date(now);
  weekFromNow.setDate(now.getDate() + 7);
  const month = now.getMonth();
  const year = now.getFullYear();

  const dueThisWeek = obligationRows.filter((o) => {
    const due = new Date(o.due_date);
    return due >= now && due <= weekFromNow && o.status !== "paid";
  }).length;

  const dueThisMonth = obligationRows.filter((o) => {
    const due = new Date(o.due_date);
    return due.getMonth() === month && due.getFullYear() === year && o.status !== "paid";
  }).length;

  const totalDebt = debtRows.reduce((sum, d) => sum + (d.current_balance ?? 0), 0);

  const weirdBillsUnpaid = weirdBillRows.filter((b) => b.status !== "paid").length;

  const currentFocusDebt =
    debtRows.find((d) => d.focus_now) ??
    [...debtRows].sort((a, b) => (a.priority_rank ?? 999) - (b.priority_rank ?? 999))[0];

  return (
    <main className="mx-auto w-full max-w-7xl space-y-8 px-4 py-8">
      <header className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {firstName ? `${firstName}'s Dashboard` : "Your Dashboard"}
          </h1>
          <p className="mt-1 text-zinc-600">Debt and obligations command center</p>
          <p className="mt-1 text-xs text-zinc-500">
            {user.primaryEmailAddress?.emailAddress} - Sign-in method: {signInMethod}
          </p>
        </div>
        <Image
          src={user.imageUrl}
          alt="Profile"
          width={40}
          height={40}
          className="rounded-full border border-zinc-200 object-cover"
        />
      </header>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <p className="text-sm text-zinc-600">Due This Week</p>
          <p className="mt-1 text-2xl font-semibold">{dueThisWeek}</p>
        </article>
        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <p className="text-sm text-zinc-600">Due This Month</p>
          <p className="mt-1 text-2xl font-semibold">{dueThisMonth}</p>
        </article>
        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <p className="text-sm text-zinc-600">Total Debt</p>
          <p className="mt-1 text-2xl font-semibold">{formatCurrency(totalDebt)}</p>
        </article>
        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <p className="text-sm text-zinc-600">Weird Bills Unpaid</p>
          <p className="mt-1 text-2xl font-semibold">{weirdBillsUnpaid}</p>
        </article>
        <article className="rounded-lg border border-zinc-200 bg-white p-4 md:col-span-2">
          <p className="text-sm text-zinc-600">Current Focus Debt</p>
          <p className="mt-1 text-xl font-semibold">
            {currentFocusDebt ? currentFocusDebt.name : "No focus debt set yet"}
          </p>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-lg font-semibold">Upcoming Obligations</h2>
          {obligationRows.length === 0 ? (
            <p className="mt-2 text-sm text-zinc-600">No obligations yet.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {obligationRows.slice(0, 5).map((o) => (
                <li key={o.id} className="flex items-center justify-between rounded-md bg-zinc-50 p-2">
                  <span>{o.title}</span>
                  <span className="font-medium">
                    {formatCurrency(o.amount)} - {o.due_date}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-lg font-semibold">Debt Priorities</h2>
          {debtRows.length === 0 ? (
            <p className="mt-2 text-sm text-zinc-600">No debt priorities yet.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {[...debtRows]
                .sort((a, b) => (a.priority_rank ?? 999) - (b.priority_rank ?? 999))
                .slice(0, 5)
                .map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-3 rounded-md bg-zinc-50 p-2">
                    <span className="truncate">
                      #{d.priority_rank} {d.name}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{formatCurrency(d.current_balance)}</span>
                      {d.focus_now ? (
                        <span className="rounded bg-zinc-900 px-2 py-0.5 text-xs text-white">Focus</span>
                      ) : (
                        <form action={setFocusDebt}>
                          <input type="hidden" name="debt_id" value={d.id} />
                          <button className="rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100">
                            Set focus
                          </button>
                        </form>
                      )}
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </article>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-lg font-semibold">Weird Bills</h2>
          {weirdBillRows.length === 0 ? (
            <p className="mt-2 text-sm text-zinc-600">No weird bills yet.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {weirdBillRows.slice(0, 5).map((b) => (
                <li key={b.id} className="flex items-center justify-between rounded-md bg-zinc-50 p-2">
                  <Link className="font-medium text-zinc-900 hover:underline" href={`/weird-bills/${b.id}`}>
                    {b.title}
                  </Link>
                  <span className="font-medium">{formatCurrency(b.total_amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-lg font-semibold">Goals</h2>
          {goalRows.length === 0 ? (
            <p className="mt-2 text-sm text-zinc-600">No goals yet.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {goalRows.slice(0, 5).map((g) => (
                <li key={g.id} className="rounded-md bg-zinc-50 p-2">
                  <p className="font-medium">{g.title}</p>
                  <p className="text-zinc-600">{g.description ?? "No description yet"}</p>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-lg font-semibold">Add Obligation</h2>
          <form action={createObligation} className="mt-3 space-y-2 text-sm">
            <input className="w-full rounded border p-2" name="title" placeholder="Rent" required />
            <div className="flex items-center rounded border bg-white">
              <span className="px-2 text-zinc-500">$</span>
              <input
                className="w-full rounded-r p-2 outline-none"
                name="amount"
                type="text"
                inputMode="decimal"
                placeholder="2000.00"
                required
              />
            </div>
            <input className="w-full rounded border p-2" name="due_date" type="date" required />
            <select className="w-full rounded border p-2" name="recurrence" defaultValue="monthly">
              <option value="monthly">monthly</option>
              <option value="weekly">weekly</option>
              <option value="one-time">one-time</option>
            </select>
            <input className="w-full rounded border p-2" name="category" placeholder="housing" required />
            <select className="w-full rounded border p-2" name="status" defaultValue="upcoming">
              <option value="upcoming">upcoming</option>
              <option value="due">due</option>
              <option value="paid">paid</option>
            </select>
            <textarea className="w-full rounded border p-2" name="notes" placeholder="Optional notes" />
            <button className="rounded bg-zinc-900 px-3 py-2 text-white hover:bg-zinc-700">Save obligation</button>
          </form>
        </article>

        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-lg font-semibold">Add Debt Priority</h2>
          <form action={createDebtPriority} className="mt-3 space-y-2 text-sm">
            <input className="w-full rounded border p-2" name="name" placeholder="Credit Card A" required />
            <input
              className="w-full rounded border p-2"
              name="current_balance"
              type="text"
              inputMode="decimal"
              placeholder="$5000.00"
              required
            />
            <input
              className="w-full rounded border p-2"
              name="monthly_payment_target"
              type="text"
              inputMode="decimal"
              placeholder="$400.00"
              required
            />
            <input className="w-full rounded border p-2" name="priority_rank" type="number" placeholder="1" required />
            <select className="w-full rounded border p-2" name="status" defaultValue="active">
              <option value="active">active</option>
              <option value="settled">settled</option>
              <option value="paused">paused</option>
            </select>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="focus_now" />
              <span>Mark as focus debt now</span>
            </label>
            <textarea className="w-full rounded border p-2" name="notes" placeholder="Optional notes" />
            <button className="rounded bg-zinc-900 px-3 py-2 text-white hover:bg-zinc-700">Save debt</button>
          </form>
        </article>

        <article className="rounded-lg border border-zinc-200 bg-white p-4">
          <h2 className="text-lg font-semibold">Add Weird Bill</h2>
          <form action={createWeirdBill} className="mt-3 space-y-2 text-sm">
            <input className="w-full rounded border p-2" name="title" placeholder="Dental bill" required />
            <input
              className="w-full rounded border p-2"
              name="total_amount"
              type="text"
              inputMode="decimal"
              placeholder="$850.00"
              required
            />
            <input className="w-full rounded border p-2" name="due_date" type="date" required />
            <input className="w-full rounded border p-2" name="category" placeholder="medical" required />
            <select className="w-full rounded border p-2" name="status" defaultValue="due">
              <option value="due">due</option>
              <option value="upcoming">upcoming</option>
              <option value="paid">paid</option>
            </select>
            <textarea className="w-full rounded border p-2" name="notes" placeholder="Optional notes" />
            <button className="rounded bg-zinc-900 px-3 py-2 text-white hover:bg-zinc-700">Save weird bill</button>
          </form>
        </article>
      </section>
    </main>
  );
}
