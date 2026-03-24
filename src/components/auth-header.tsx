import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { auth, currentUser } from "@clerk/nextjs/server";

export async function AuthHeader() {
  const { userId } = await auth();
  const isSignedIn = Boolean(userId);
  const user = isSignedIn ? await currentUser() : null;
  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim() ||
    user?.username ||
    "User";

  return (
    <header className="border-b border-zinc-200 bg-white text-zinc-900">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3">
        <p className="text-base font-bold tracking-tight">finViz</p>
        <div className="flex items-center gap-3">
          {!isSignedIn ? (
            <Link
              href="/sign-in"
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100"
            >
              Sign in
            </Link>
          ) : (
            <>
              <div className="text-right">
                <p className="text-sm font-medium">{displayName}</p>
                <p className="text-xs text-zinc-500">
                  {user?.primaryEmailAddress?.emailAddress ?? ""}
                </p>
              </div>
              <UserButton />
            </>
          )}
        </div>
      </div>
    </header>
  );
}
