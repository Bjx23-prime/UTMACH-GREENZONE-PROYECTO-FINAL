
DROP VIEW IF EXISTS public.profiles_public;

CREATE OR REPLACE FUNCTION public.get_public_profiles(_limit int DEFAULT 50)
RETURNS TABLE (
  id uuid, username text, full_name text, level int, points int, experience int,
  streak int, profile_frame text, avatar_url text, carrera text, created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.username, p.full_name, p.level, p.points, p.experience, p.streak,
         p.profile_frame, p.avatar_url, p.carrera, p.created_at
  FROM public.profiles p
  ORDER BY p.points DESC
  LIMIT GREATEST(_limit, 0);
$$;

REVOKE ALL ON FUNCTION public.get_public_profiles(int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_profiles(int) TO authenticated;

CREATE OR REPLACE FUNCTION public.username_exists(_username text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS(SELECT 1 FROM public.profiles WHERE username ILIKE _username);
$$;

REVOKE ALL ON FUNCTION public.username_exists(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.username_exists(text) TO anon, authenticated;
