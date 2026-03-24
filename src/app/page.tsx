import Link from "next/link";
import { auth } from "@clerk/nextjs/server";

export default async function Home() {
  const { userId } = await auth();
  const isSignedIn = Boolean(userId);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-10">
      <section className="w-full rounded-xl border border-zinc-200 bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-bold tracking-tight">finViz</h1>
        <p className="mt-3 max-w-2xl text-zinc-700">
          A debt and obligations command center. Manual-first, simple, and built
          for urgent daily action.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {!isSignedIn ? (
            <>
              <Link
                href="/sign-in"
                className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-100"
              >
                Create account
              </Link>
            </>
          ) : (
            <Link
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
              href="/dashboard"
            >
              Go to dashboard
            </Link>
          )}
        </div>
      </section>
    </main>
  );
}
