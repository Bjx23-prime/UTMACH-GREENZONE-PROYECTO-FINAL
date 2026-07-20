import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

/**
 * Delete the authenticated user's account after re-verifying their password.
 * Cascade deletes handle profiles, user_achievements and game_sessions.
 */
export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ password: z.string().min(1, "Contraseña requerida") }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const userId = context.userId;

    // 1. Get user's email so we can re-verify their password
    const { data: profile, error: profileErr } = await context.supabase
      .from("profiles")
      .select("email, username")
      .eq("id", userId)
      .maybeSingle();
    if (profileErr || !profile) {
      throw new Response("Perfil no encontrado", { status: 404 });
    }

    // 2. Re-verify password with a temporary anon client (no session persistence)
    const SUPABASE_URL = process.env.SUPABASE_URL!;
    const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY!;
    const verifier = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    const { data: signIn, error: signInErr } = await verifier.auth.signInWithPassword({
      email: profile.email,
      password: data.password,
    });
    if (signInErr || !signIn.user || signIn.user.id !== userId) {
      throw new Response("Contraseña incorrecta", { status: 401 });
    }

    // 3. Audit log
    console.log(`[account-delete] user_id=${userId} username=${profile.username} at=${new Date().toISOString()}`);

    // 4. Admin delete (cascades via FKs)
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: delErr } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (delErr) {
      console.error("[account-delete] failed", delErr);
      throw new Response("No se pudo eliminar la cuenta", { status: 500 });
    }

    return { ok: true };
  });
