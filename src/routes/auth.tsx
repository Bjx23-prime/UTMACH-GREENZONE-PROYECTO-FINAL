import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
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

const usernameRegex = /^[a-zA-Z0-9_]+$/;

const signupSchema = z.object({
  full_name: z.string().trim().min(2, "Nombre requerido").max(80),
  username: z.string().trim().min(3, "Mín. 3 caracteres").max(30).regex(usernameRegex, "Solo letras, números y _"),
  password: z.string().min(6, "Mín. 6 caracteres").max(100),
  carrera: z.string().trim().min(2, "Carrera requerida").max(80),
  facultad: z.string().trim().min(2, "Facultad requerida").max(80),
  paralelo: z.string().trim().min(1, "Paralelo requerido").max(10),
});

const signinSchema = z.object({
  username: z.string().trim().min(1, "Ingresa tu usuario"),
  password: z.string().min(1, "Ingresa tu contraseña"),
});

// Synthetic email so auth users can be identified by username alone
function usernameToEmail(username: string) {
  return `${username.trim().toLowerCase()}@greenzone.local`;
}

function AuthPage() {
  const { mode: initialMode } = Route.useSearch();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode ?? "signin");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "", username: "", password: "",
    carrera: "", facultad: "", paralelo: "",
  });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const parsed = signupSchema.safeParse(form);
        if (!parsed.success) { toast.error(parsed.error.issues[0]!.message); return; }
        // Check username uniqueness up-front for clearer error
        const { data: exists } = await supabase.from("profiles")
          .select("id").ilike("username", parsed.data.username).maybeSingle();
        if (exists) { toast.error("Este usuario ya está en uso"); return; }

        const email = usernameToEmail(parsed.data.username);
        const { error } = await supabase.auth.signUp({
          email,
          password: parsed.data.password,
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`,
            data: {
              full_name: parsed.data.full_name,
              username: parsed.data.username,
              carrera: parsed.data.carrera,
              facultad: parsed.data.facultad,
              paralelo: parsed.data.paralelo,
            },
          },
        });
        if (error) {
          if (error.message.toLowerCase().includes("registered")) toast.error("Este usuario ya está en uso");
          else toast.error(error.message);
          return;
        }
        toast.success("¡Cuenta creada! Bienvenido a GreenZone 🌱");
        navigate({ to: "/dashboard" });
      } else {
        const parsed = signinSchema.safeParse(form);
        if (!parsed.success) { toast.error(parsed.error.issues[0]!.message); return; }
        const email = usernameToEmail(parsed.data.username);
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password: parsed.data.password,
        });
        if (error) { toast.error("Usuario o contraseña incorrectos"); return; }
        toast.success("¡Bienvenido de vuelta! 🌿");
        navigate({ to: "/dashboard" });
      }
    } finally { setLoading(false); }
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

          <form onSubmit={handleSubmit} className="mt-6 space-y-3">
            {mode === "signup" && (
              <>
                <Field label="Nombre completo" value={form.full_name} onChange={(v) => set("full_name", v)} />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Usuario" value={form.username} onChange={(v) => set("username", v)} placeholder="miusuario" />
                  <Field label="Paralelo" value={form.paralelo} onChange={(v) => set("paralelo", v)} placeholder="A, B..." />
                </div>
                <Field label="Facultad" value={form.facultad} onChange={(v) => set("facultad", v)} placeholder="Ing. Química y de Alimentos" />
                <Field label="Carrera" value={form.carrera} onChange={(v) => set("carrera", v)} placeholder="Ing. de Software" />
              </>
            )}
            {mode === "signin" && (
              <Field label="Usuario" value={form.username} onChange={(v) => set("username", v)} placeholder="miusuario" />
            )}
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
        autoComplete={type === "password" ? "current-password" : "off"}
      />
    </label>
  );
}
