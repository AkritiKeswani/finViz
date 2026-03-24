import Link from "next/link";
import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";

export default async function Home() {
  const { userId } = await auth();
  const isSignedIn = Boolean(userId);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-10">
      <section className="w-full rounded-xl border bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-bold tracking-tight">finViz</h1>
        <p className="mt-3 max-w-2xl text-zinc-600">
          A debt and obligations command center. Manual-first, simple, and built
          for urgent daily action.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {!isSignedIn ? (
            <>
            <SignInButton mode="modal">
              <button className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700">
                Sign in
              </button>
            </SignInButton>
            <SignUpButton mode="modal">
              <button className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-zinc-50">
                Create account
              </button>
            </SignUpButton>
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
