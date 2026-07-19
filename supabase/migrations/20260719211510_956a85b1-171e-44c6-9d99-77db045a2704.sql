
-- PROFILES
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  carrera TEXT,
  facultad TEXT,
  paralelo TEXT,
  points INTEGER NOT NULL DEFAULT 0,
  level INTEGER NOT NULL DEFAULT 1,
  experience INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  avatar_url TEXT,
  profile_frame TEXT NOT NULL DEFAULT 'comun',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are viewable by authenticated users"
  ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- ACHIEVEMENTS CATALOG
CREATE TABLE public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'trophy',
  points INTEGER NOT NULL DEFAULT 100,
  rarity TEXT NOT NULL DEFAULT 'comun',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.achievements TO authenticated;
GRANT ALL ON public.achievements TO service_role;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Achievements are viewable by authenticated"
  ON public.achievements FOR SELECT TO authenticated USING (true);

-- USER_ACHIEVEMENTS
CREATE TABLE public.user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, achievement_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_achievements TO authenticated;
GRANT ALL ON public.user_achievements TO service_role;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own unlocked achievements or others' (ranking)"
  ON public.user_achievements FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users insert own achievements"
  ON public.user_achievements FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- GAME SESSIONS
CREATE TABLE public.game_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game_code TEXT NOT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.game_sessions TO authenticated;
GRANT ALL ON public.game_sessions TO service_role;
ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own game sessions"
  ON public.game_sessions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own game sessions"
  ON public.game_sessions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, username, full_name, email, carrera, facultad, paralelo)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', SPLIT_PART(NEW.email,'@',1)),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    NEW.raw_user_meta_data->>'carrera',
    NEW.raw_user_meta_data->>'facultad',
    NEW.raw_user_meta_data->>'paralelo'
  );
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Seed achievements catalog
INSERT INTO public.achievements (code, name, description, category, icon, points, rarity) VALUES
  ('primera_limpieza','Primera Limpieza','Completa tu primera limpieza de zona','limpieza','sparkles',50,'comun'),
  ('eco_guardian','Eco Guardián','Completa 10 limpiezas','limpieza','shield',200,'raro'),
  ('veterano_verde','Veterano Verde','Completa 50 misiones','participacion','award',500,'epico'),
  ('leyenda_greenzone','Leyenda GreenZone','Alcanza el nivel 20','especial','crown',2000,'legendario'),
  ('limpieza_relampago','Limpieza Relámpago','Limpia una zona en menos de 30s','limpieza','zap',150,'raro'),
  ('maestro_reciclaje','Maestro del Reciclaje','Clasifica 100 residuos correctamente','limpieza','recycle',300,'epico'),
  ('defensor_bosque','Defensor del Bosque','Planta 25 árboles','limpieza','trees',250,'raro'),
  ('protector_comedores','Protector de Comedores','Limpia el área de comedores 10 veces','limpieza','utensils',200,'raro'),
  ('heroe_ambiental','Héroe Ambiental','Acumula 5000 puntos','limpieza','medal',1000,'epico'),
  ('primer_dia','Primer Día','Inicia sesión por primera vez','participacion','calendar',25,'comun'),
  ('constancia_verde','Constancia Verde','Racha de 3 días','participacion','flame',75,'comun'),
  ('guardian_semanal','Guardián Semanal','Racha de 7 días','participacion','flame',200,'raro'),
  ('guardian_mensual','Guardián Mensual','Racha de 30 días','participacion','flame',800,'epico'),
  ('top_3','Top 3','Entra al top 3 del ranking','ranking','trophy',500,'epico'),
  ('numero_1_mes','Número 1 del Mes','Sé el #1 en ranking mensual','ranking','crown',1500,'legendario'),
  ('campeon_greenzone','Campeón GreenZone','Sé #1 durante 3 meses','ranking','crown',3000,'mitico'),
  ('salvador_ecosistema','Salvador del Ecosistema','Completa todos los tipos de minijuegos','especial','globe',1200,'legendario'),
  ('leyenda_ecologica','Leyenda Ecológica','Desbloquea 20 logros','especial','star',2500,'legendario'),
  ('guardian_supremo','Guardián Supremo','Alcanza el nivel máximo','especial','crown',5000,'mitico');
