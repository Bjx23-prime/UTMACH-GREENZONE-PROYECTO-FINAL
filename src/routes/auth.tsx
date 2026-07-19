import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Leaf } from "lucide-react";
import { toast } from "sonner";

const authSearchSchema = z.object({
  mode: z.enum(["signin", "signup"]).optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: authSearchSchema,
  head: () => ({ meta: [{ title: "Iniciar sesión — GreenZone" }] }),
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/dashboard" });
  },
  component: AuthPage,
});

const signupSchema = z.object({
  full_name: z.string().trim().min(2, "Nombre requerido").max(80),
  email: z.string().trim().email("Correo inválido").max(200),
  username: z.string().trim().min(3, "Mín. 3 caracteres").max(30).regex(/^[a-zA-Z0-9_]+$/, "Solo letras, números, _"),
  password: z.string().min(6, "Mín. 6 caracteres").max(100),
  carrera: z.string().trim().min(2).max(80),
  facultad: z.string().trim().min(2).max(80),
  paralelo: z.string().trim().min(1).max(10),
});

function AuthPage() {
  const { mode: initialMode } = Route.useSearch();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode ?? "signin");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "", email: "", username: "", password: "",
    carrera: "", facultad: "", paralelo: "",
  });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const parsed = signupSchema.safeParse(form);
        if (!parsed.success) { toast.error(parsed.error.issues[0].message); return; }
        const { error } = await supabase.auth.signUp({
          email: form.email,
          password: form.password,
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`,
            data: {
              full_name: form.full_name,
              username: form.username,
              carrera: form.carrera,
              facultad: form.facultad,
              paralelo: form.paralelo,
            },
          },
        });
        if (error) { toast.error(error.message); return; }
        toast.success("¡Cuenta creada! Bienvenido a GreenZone 🌱");
        navigate({ to: "/dashboard" });
      } else {
        // Sign in supports "usuario o correo"
        let email = form.email;
        if (!email.includes("@")) {
          // Look up email by username
          const { data } = await supabase.from("profiles").select("email").eq("username", email).maybeSingle();
          if (data?.email) email = data.email;
        }
        const { error } = await supabase.auth.signInWithPassword({ email, password: form.password });
        if (error) { toast.error("Credenciales inválidas"); return; }
        toast.success("¡Bienvenido de vuelta! 🌿");
        navigate({ to: "/dashboard" });
      }
    } finally { setLoading(false); }
  }

  async function handleGoogle() {
    const res = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (res.error) { toast.error("Error con Google"); return; }
    if (res.redirected) return;
    navigate({ to: "/dashboard" });
  }

  return (
    <div className="min-h-screen grid md:grid-cols-2">
      {/* Panel decorativo */}
      <div className="hidden md:flex gradient-forest text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-2 font-display font-bold text-2xl">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/15 backdrop-blur">
              <Leaf className="h-6 w-6" />
            </span>
            GreenZone
          </div>
        </div>
        <div className="relative z-10">
          <h2 className="text-5xl font-display font-black leading-tight">Cada acción cuenta.</h2>
          <p className="mt-4 text-white/80 text-lg">Únete a la comunidad de Guardianes que protegen las áreas verdes de la UTMACH.</p>
        </div>
        <div className="pointer-events-none absolute -bottom-20 -right-20 text-[20rem] opacity-10">🌳</div>
        <div className="pointer-events-none absolute top-1/3 left-10 text-8xl animate-float opacity-20">🌿</div>
      </div>

      {/* Formulario */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="md:hidden flex items-center gap-2 font-display font-bold text-xl mb-8">
            <span className="grid h-10 w-10 place-items-center rounded-xl gradient-hero"><Leaf className="h-5 w-5 text-white" /></span>
            GreenZone
          </div>

          <h1 className="text-3xl font-display font-black">
            {mode === "signup" ? "Crear cuenta" : "Iniciar sesión"}
          </h1>
          <p className="mt-1 text-muted-foreground text-sm">
            {mode === "signup" ? "Empieza tu aventura ecológica hoy." : "Bienvenido de vuelta, Guardián."}
          </p>

          <button onClick={handleGoogle} className="mt-6 w-full flex items-center justify-center gap-2 rounded-full border-2 border-border bg-card px-4 py-3 font-medium hover:border-primary transition">
            <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
            Continuar con Google
          </button>

          <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> o con correo <span className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === "signup" && (
              <>
                <Field label="Nombre completo" value={form.full_name} onChange={(v) => set("full_name", v)} />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Usuario" value={form.username} onChange={(v) => set("username", v)} />
                  <Field label="Paralelo" value={form.paralelo} onChange={(v) => set("paralelo", v)} placeholder="A, B..." />
                </div>
                <Field label="Facultad" value={form.facultad} onChange={(v) => set("facultad", v)} placeholder="Ing. Química y de Alimentos" />
                <Field label="Carrera" value={form.carrera} onChange={(v) => set("carrera", v)} placeholder="Ing. de Software" />
              </>
            )}
            <Field
              label={mode === "signup" ? "Correo institucional" : "Usuario o correo"}
              value={form.email}
              onChange={(v) => set("email", v)}
              type={mode === "signup" ? "email" : "text"}
            />
            <Field label="Contraseña" type="password" value={form.password} onChange={(v) => set("password", v)} />

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full gradient-hero text-white px-6 py-3 font-bold eco-glow hover:scale-[1.02] transition disabled:opacity-60"
            >
              {loading ? "Cargando..." : mode === "signup" ? "🌱 Crear cuenta" : "Ingresar"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "signup" ? "¿Ya tienes cuenta?" : "¿Nuevo en GreenZone?"}{" "}
            <button className="text-primary font-semibold hover:underline" onClick={() => setMode(mode === "signup" ? "signin" : "signup")}>
              {mode === "signup" ? "Inicia sesión" : "Crea una cuenta"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", placeholder }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-foreground/80">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-xl border-2 border-border bg-card px-4 py-2.5 text-sm outline-none focus:border-primary transition"
        required
      />
    </label>
  );
}
