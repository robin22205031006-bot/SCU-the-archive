import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import {
  findAuthUserByEmail,
  isSuperadminEmail,
  isVerifiedSuperadmin,
  normalizeEmail,
} from "./roles";

async function assertRoleManager(context: {
  userId: string;
  claims: unknown;
  supabase: SupabaseClient<Database>;
}) {
  const [{ data: banned }, { data, error }] = await Promise.all([
    context.supabase.rpc("is_banned", { _uid: context.userId }),
    context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    }),
  ]);
  if (banned === true || error || !data) throw new Error("Only admins can manage roles.");
}

/** Grants the hardcoded Superadmin a real `admin` row so RLS-protected writes keep working. */
export const ensureSuperadminAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({}).parse(d ?? {}))
  .handler(async ({ context }) => {
    const { data: identity, error: identityError } = await context.supabase.auth.getUser();
    if (
      identityError ||
      identity.user?.id !== context.userId ||
      !isVerifiedSuperadmin(identity.user)
    )
      return { granted: false };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing, error: readError } = await supabaseAdmin
      .from("user_roles")
      .select("id")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    if (readError) throw new Error("Superadmin access could not be verified.");
    if (existing) return { granted: true };

    const { error } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: context.userId, role: "admin" });
    if (error && error.code !== "23505")
      throw new Error("Superadmin access could not be activated.");
    return { granted: true };
  });

export const listUserRoles = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({}).parse(d ?? {}))
  .handler(async ({ context }) => {
    await assertRoleManager(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("user_roles").select("user_id, role");
    if (error) throw new Error("Roles could not be loaded.");
    return data ?? [];
  });

export const setUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        email: z.string().email().optional(),
        userId: z.string().min(1).optional(),
        role: z.enum(["admin", "moderator", "user"]).nullable(),
      })
      .refine((v) => v.email || v.userId, { message: "Provide an email or user ID." })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertRoleManager(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let targetUserId: string | null = null;
    let targetEmail: string | null = null;

    if (data.userId) {
      const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.getUserById(
        data.userId,
      );
      if (authError || !authUser.user) throw new Error("No member found with that user ID.");
      targetUserId = authUser.user.id;
      targetEmail = authUser.user.email ?? null;
    } else if (data.email) {
      // Resolve through Auth (exact, case-insensitive email), never profiles.email:
      // members can edit their profile row, so it must not decide who gets a role.
      const target = normalizeEmail(data.email);
      const perPage = 1000;
      for (let page = 1; page <= 50 && !targetUserId; page++) {
        const { data: list, error: listError } = await supabaseAdmin.auth.admin.listUsers({
          page,
          perPage,
        });
        if (listError) throw new Error("The member could not be found.");
        const match = findAuthUserByEmail(list.users, target);
        if (match) {
          targetUserId = match.id;
          targetEmail = match.email ?? target;
        }
        if (list.users.length < perPage) break;
      }
      if (!targetUserId) throw new Error("No member found with that email.");
    }

    if (!targetUserId) throw new Error("No member found.");
    // Profile emails are editable display data; protect the target using Auth's identity.
    const { data: targetIdentity, error: targetError } =
      await supabaseAdmin.auth.admin.getUserById(targetUserId);
    if (targetError || !targetIdentity.user) throw new Error("The member could not be verified.");
    targetEmail = targetIdentity.user.email ?? null;
    if (isSuperadminEmail(targetEmail))
      throw new Error("The Superadmin account cannot be changed here.");

    const { error: deleteError } = await supabaseAdmin
      .from("user_roles")
      .delete()
      .eq("user_id", targetUserId);
    if (deleteError) throw new Error("The role could not be updated.");
    if (data.role && data.role !== "user") {
      const { error } = await supabaseAdmin
        .from("user_roles")
        .insert({ user_id: targetUserId, role: data.role });
      if (error) throw new Error("The role could not be saved.");
    }
    return { ok: true, email: targetEmail };
  });
