import { supabase } from "@/lib/supabase";

// Temporary smoke test: run once after creating tables, then delete.
export async function testObligationInsert(userId: string) {
  return await supabase.from("obligations").insert([
    {
      user_id: userId,
      title: "Rent",
      amount: 2000,
      due_date: "2026-04-01",
      recurrence: "monthly",
      category: "housing",
      status: "upcoming",
    },
  ]);
}
