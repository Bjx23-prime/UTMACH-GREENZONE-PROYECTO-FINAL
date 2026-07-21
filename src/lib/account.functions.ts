import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Delete the authenticated user's account after verifying username match.
 * Cascade deletes handle profiles, user_achievements and game_sessions.
 */
export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ username: z.string().min(1, "Usuario requerido") }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const userId = context.userId;

    // 1. Get user's profile to verify username match
    const { data: profile, error: profileErr } = await context.supabase
      .from("profiles")
      .select("username")
      .eq("id", userId)
      .maybeSingle();
    if (profileErr || !profile) {
      throw new Response("Perfil no encontrado", { status: 404 });
    }

    if (data.username.trim() !== profile.username) {
      throw new Response("El nombre de usuario no coincide", { status: 401 });
    }

    // 2. Audit log
    console.log(
      `[account-delete] user_id=${userId} username=${profile.username} at=${new Date().toISOString()}`,
    );

    // 3. Admin delete (cascades via FKs)
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: delErr } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (delErr) {
      console.error("[account-delete] failed", delErr);
      throw new Response("No se pudo eliminar la cuenta", { status: 500 });
    }

    return { ok: true };
  });
