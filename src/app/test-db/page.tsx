import { supabase } from "@/lib/supabase";
import { requireVerifiedUser } from "@/lib/require-verified-user";

export default async function TestDbPage() {
  const user = await requireVerifiedUser();
  const { data, error } = await supabase
    .from("obligations")
    .select("*")
    .eq("user_id", user.id);

  if (error) {
    return <pre>{JSON.stringify(error, null, 2)}</pre>;
  }

  return (
    <main className="p-8">
      <h1 className="mb-4 text-2xl font-bold">Supabase Test</h1>
      <pre>{JSON.stringify(data, null, 2)}</pre>
    </main>
  );
}
