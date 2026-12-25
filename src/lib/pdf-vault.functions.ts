import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/**
 * Admin check through the persisted role only. The Superadmin gets a real `admin`
 * row (signup trigger / ensureSuperadminAccess), so an unconfirmed JWT email claim
 * never grants access.
 */
async function assertAdmin(supabase: SupabaseClient<Database>, userId: string) {
  const [{ data: banned }, { data, error }] = await Promise.all([
    supabase.rpc("is_banned", { _uid: userId }),
    supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
  ]);
  if (banned === true || error || !data) throw new Error("Only the admin can do this.");
}

/**
 * Embed a batch of vault text chunks (admin-only). The browser chunks the PDF,
 * then calls this per batch; vectors are stored client-side via PostgREST.
 */
export const embedVaultTexts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        texts: z.array(z.string().min(1).max(4000)).min(1).max(100),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { embedGemini, pickGeminiKey } = await import("./gemini.server");
    return { embeddings: await embedGemini(pickGeminiKey("admin"), data.texts) };
  });
