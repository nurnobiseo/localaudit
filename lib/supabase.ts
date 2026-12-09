import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

export const isSupabaseConfigured =
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) && Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

let browserClient: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (browserClient) return browserClient;
  browserClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
  );
  return browserClient;
}

export async function getCurrentUser(): Promise<User | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}

export async function signOutUser(): Promise<void> {
  const sb = getSupabase();
  if (sb) await sb.auth.signOut();
}

export async function saveAudit(
  userId: string,
  result: { url: string; businessName: string | null; city: string | null; service: string | null; score: number; grade: string },
): Promise<"saved" | "table-missing" | "not-configured" | "error"> {
  const sb = getSupabase();
  if (!sb) return "not-configured";
  const { error } = await sb.from("audit_history").insert({
    user_id: userId,
    url: result.url,
    business_name: result.businessName,
    city: result.city,
    service: result.service,
    score: result.score,
    grade: result.grade,
  });
  if (!error) return "saved";
  if (error.code === "42P01" || /relation .* does not exist/i.test(error.message)) return "table-missing";
  return "error";
}
