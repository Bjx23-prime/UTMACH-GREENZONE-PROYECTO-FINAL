
DROP POLICY IF EXISTS "Profiles are viewable by authenticated users" ON public.profiles;

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE OR REPLACE VIEW public.profiles_public AS
SELECT id, username, full_name, level, points, experience, streak,
       profile_frame, avatar_url, carrera, created_at
FROM public.profiles;

GRANT SELECT ON public.profiles_public TO authenticated, anon;
