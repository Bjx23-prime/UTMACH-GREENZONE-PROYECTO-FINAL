
-- ============== ZONES CATALOG ==============
CREATE TABLE public.zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  status text NOT NULL DEFAULT 'estable',
  priority text NOT NULL DEFAULT 'media',
  waste_pct numeric NOT NULL DEFAULT 40,
  cleanliness_pct numeric NOT NULL DEFAULT 60,
  cleanups_count integer NOT NULL DEFAULT 0,
  interventions_count integer NOT NULL DEFAULT 0,
  last_cleaned_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.zones TO authenticated;
GRANT ALL ON public.zones TO service_role;

ALTER TABLE public.zones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Zones viewable by authenticated" ON public.zones
  FOR SELECT TO authenticated USING (true);

-- Seed 5 default zones
INSERT INTO public.zones (code, name, status, priority, waste_pct, cleanliness_pct) VALUES
  ('bosque',    'Bosque',    'estable', 'alta',  55, 45),
  ('entrada',   'Entrada',   'estable', 'alta',  40, 60),
  ('bloque5',   'Bloque 5',  'estable', 'media', 50, 50),
  ('gimnasio',  'Gimnasio',  'estable', 'media', 35, 65),
  ('comedores', 'Comedores', 'critica','critica',75, 25);

-- ============== ZONE CLEANUPS ==============
CREATE TABLE public.zone_cleanups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  zone_id uuid NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
  score integer NOT NULL DEFAULT 0,
  duration_seconds integer NOT NULL DEFAULT 0,
  waste_removed integer NOT NULL DEFAULT 0,
  cleaned_on date NOT NULL DEFAULT (now() AT TIME ZONE 'utc')::date,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX zone_cleanups_zone_idx ON public.zone_cleanups(zone_id);
CREATE INDEX zone_cleanups_user_idx ON public.zone_cleanups(user_id);
CREATE INDEX zone_cleanups_day_idx  ON public.zone_cleanups(cleaned_on);

GRANT SELECT, INSERT ON public.zone_cleanups TO authenticated;
GRANT ALL ON public.zone_cleanups TO service_role;

ALTER TABLE public.zone_cleanups ENABLE ROW LEVEL SECURITY;

-- All authenticated users can read cleanups (needed for global stats)
CREATE POLICY "Cleanups readable by authenticated" ON public.zone_cleanups
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users insert own cleanups" ON public.zone_cleanups
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Trigger: recompute zone aggregates on cleanup insert
CREATE OR REPLACE FUNCTION public.zone_after_cleanup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_waste numeric;
  new_clean numeric;
  new_status text;
  new_priority text;
BEGIN
  -- Reduce waste, increase cleanliness (bounded 0..100)
  SELECT GREATEST(0, waste_pct - 12), LEAST(100, cleanliness_pct + 12)
    INTO new_waste, new_clean
    FROM public.zones WHERE id = NEW.zone_id;

  new_status := CASE
    WHEN new_clean >= 80 THEN 'limpia'
    WHEN new_clean >= 50 THEN 'estable'
    WHEN new_clean >= 25 THEN 'contaminada'
    ELSE 'critica'
  END;
  new_priority := CASE
    WHEN new_waste >= 70 THEN 'critica'
    WHEN new_waste >= 50 THEN 'alta'
    WHEN new_waste >= 30 THEN 'media'
    ELSE 'baja'
  END;

  UPDATE public.zones
    SET waste_pct = new_waste,
        cleanliness_pct = new_clean,
        status = new_status,
        priority = new_priority,
        cleanups_count = cleanups_count + 1,
        interventions_count = interventions_count + 1,
        last_cleaned_at = now(),
        updated_at = now()
    WHERE id = NEW.zone_id;
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_zone_after_cleanup
  AFTER INSERT ON public.zone_cleanups
  FOR EACH ROW EXECUTE FUNCTION public.zone_after_cleanup();

-- Passive drift: waste creeps back up slowly (called by stats page)
CREATE OR REPLACE FUNCTION public.drift_zones()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.zones
    SET waste_pct = LEAST(100, waste_pct + 1),
        cleanliness_pct = GREATEST(0, cleanliness_pct - 1),
        updated_at = now()
    WHERE last_cleaned_at IS NULL OR last_cleaned_at < now() - interval '1 day';
END; $$;

REVOKE ALL ON FUNCTION public.drift_zones() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.drift_zones() TO authenticated;

-- ============== STATS RPCs ==============

-- Global aggregate stats
CREATE OR REPLACE FUNCTION public.get_global_stats()
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'total_users', (SELECT count(*) FROM public.profiles),
    'total_points', COALESCE((SELECT sum(points) FROM public.profiles), 0),
    'avg_points', COALESCE((SELECT round(avg(points)::numeric, 1) FROM public.profiles), 0),
    'total_cleanups', (SELECT count(*) FROM public.zone_cleanups),
    'total_waste_removed', COALESCE((SELECT sum(waste_removed) FROM public.zone_cleanups), 0),
    'avg_cleanup_seconds', COALESCE((SELECT round(avg(duration_seconds)::numeric,1) FROM public.zone_cleanups), 0),
    'avg_points_per_cleanup', COALESCE((SELECT round(avg(score)::numeric,1) FROM public.zone_cleanups), 0),
    'avg_cleanups_per_day', COALESCE((
      SELECT round((count(*)::numeric / GREATEST(1, (max(cleaned_on) - min(cleaned_on) + 1))), 2)
      FROM public.zone_cleanups
    ), 0),
    'total_missions_completed', (SELECT count(*) FROM public.game_sessions WHERE game_code <> 'limpieza_zonas' AND (metadata->>'success')::boolean IS NOT FALSE),
    'total_missions_failed', (SELECT count(*) FROM public.game_sessions WHERE game_code <> 'limpieza_zonas' AND (metadata->>'success')::boolean = false),
    'total_achievements_unlocked', (SELECT count(*) FROM public.user_achievements),
    'total_achievements_available', (SELECT count(*) FROM public.achievements),
    'campus_cleanliness_pct', COALESCE((SELECT round(avg(cleanliness_pct)::numeric,1) FROM public.zones), 0)
  );
$$;

-- User leaderboard (all users, aggregated)
CREATE OR REPLACE FUNCTION public.get_user_stats_ranking()
RETURNS TABLE (
  id uuid,
  username text,
  full_name text,
  avatar_url text,
  points integer,
  level integer,
  streak integer,
  cleanups_count bigint,
  missions_count bigint,
  achievements_count bigint,
  participation_pct numeric
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  WITH totals AS (
    SELECT GREATEST(1, sum(points))::numeric AS total_pts FROM public.profiles
  )
  SELECT p.id, p.username, p.full_name, p.avatar_url, p.points, p.level, p.streak,
    COALESCE((SELECT count(*) FROM public.zone_cleanups zc WHERE zc.user_id = p.id), 0) AS cleanups_count,
    COALESCE((SELECT count(*) FROM public.game_sessions gs
      WHERE gs.user_id = p.id AND gs.game_code <> 'limpieza_zonas'), 0) AS missions_count,
    COALESCE((SELECT count(*) FROM public.user_achievements ua WHERE ua.user_id = p.id), 0) AS achievements_count,
    round((p.points::numeric / (SELECT total_pts FROM totals)) * 100, 2) AS participation_pct
  FROM public.profiles p
  ORDER BY p.points DESC;
$$;

-- Zone stats (all zones)
CREATE OR REPLACE FUNCTION public.get_zone_stats()
RETURNS TABLE (
  id uuid,
  code text,
  name text,
  status text,
  priority text,
  waste_pct numeric,
  cleanliness_pct numeric,
  cleanups_count integer,
  interventions_count integer,
  last_cleaned_at timestamptz
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, code, name, status, priority, waste_pct, cleanliness_pct,
         cleanups_count, interventions_count, last_cleaned_at
  FROM public.zones
  ORDER BY name;
$$;

-- Weekly cleanup matrix for a given week start (Monday date)
CREATE OR REPLACE FUNCTION public.get_weekly_cleanup_matrix(_week_start date)
RETURNS TABLE (
  zone_id uuid,
  zone_code text,
  zone_name text,
  day_offset int,
  cleanups bigint
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT z.id, z.code, z.name, d AS day_offset,
    (SELECT count(*) FROM public.zone_cleanups zc
      WHERE zc.zone_id = z.id AND zc.cleaned_on = _week_start + d)
  FROM public.zones z
  CROSS JOIN generate_series(0, 6) AS d
  ORDER BY z.name, d;
$$;

-- Achievement unlock stats (global)
CREATE OR REPLACE FUNCTION public.get_achievement_stats()
RETURNS TABLE (
  id uuid,
  code text,
  name text,
  rarity text,
  points integer,
  unlocks bigint,
  unlock_pct numeric
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  WITH u AS (SELECT GREATEST(1, count(*))::numeric AS n FROM public.profiles)
  SELECT a.id, a.code, a.name, a.rarity, a.points,
    (SELECT count(*) FROM public.user_achievements ua WHERE ua.achievement_id = a.id) AS unlocks,
    round(((SELECT count(*) FROM public.user_achievements ua WHERE ua.achievement_id = a.id)::numeric
      / (SELECT n FROM u)) * 100, 1) AS unlock_pct
  FROM public.achievements a
  ORDER BY unlocks DESC, a.rarity;
$$;

-- Mission stats per game_code (global)
CREATE OR REPLACE FUNCTION public.get_mission_stats()
RETURNS TABLE (
  game_code text,
  plays bigint,
  successes bigint,
  failures bigint,
  success_pct numeric,
  avg_seconds numeric
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT gs.game_code,
    count(*) AS plays,
    count(*) FILTER (WHERE (gs.metadata->>'success')::boolean IS NOT FALSE) AS successes,
    count(*) FILTER (WHERE (gs.metadata->>'success')::boolean = false) AS failures,
    round((count(*) FILTER (WHERE (gs.metadata->>'success')::boolean IS NOT FALSE)::numeric
      / GREATEST(1, count(*))) * 100, 1) AS success_pct,
    round(avg(duration_seconds)::numeric, 1) AS avg_seconds
  FROM public.game_sessions gs
  WHERE gs.game_code <> 'limpieza_zonas'
  GROUP BY gs.game_code
  ORDER BY plays DESC;
$$;

-- Personal activity history
CREATE OR REPLACE FUNCTION public.get_my_activity(_limit int DEFAULT 50)
RETURNS TABLE (
  kind text,
  label text,
  score integer,
  created_at timestamptz
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  (SELECT 'limpieza'::text, z.name, zc.score, zc.created_at
    FROM public.zone_cleanups zc JOIN public.zones z ON z.id = zc.zone_id
    WHERE zc.user_id = auth.uid())
  UNION ALL
  (SELECT 'mision'::text, gs.game_code, gs.score, gs.created_at
    FROM public.game_sessions gs WHERE gs.user_id = auth.uid() AND gs.game_code <> 'limpieza_zonas')
  UNION ALL
  (SELECT 'logro'::text, a.name, a.points, ua.unlocked_at
    FROM public.user_achievements ua JOIN public.achievements a ON a.id = ua.achievement_id
    WHERE ua.user_id = auth.uid())
  ORDER BY created_at DESC
  LIMIT GREATEST(_limit, 0);
$$;

REVOKE ALL ON FUNCTION public.get_global_stats() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_user_stats_ranking() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_zone_stats() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_weekly_cleanup_matrix(date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_achievement_stats() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_mission_stats() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_my_activity(int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_global_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_stats_ranking() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_zone_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_weekly_cleanup_matrix(date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_achievement_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_mission_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_activity(int) TO authenticated;
