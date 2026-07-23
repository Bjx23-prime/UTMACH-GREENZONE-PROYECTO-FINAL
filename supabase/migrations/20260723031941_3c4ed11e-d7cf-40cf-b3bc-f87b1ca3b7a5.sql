
-- Drop stale versions first (return types changed)
DROP FUNCTION IF EXISTS public.get_global_stats();
DROP FUNCTION IF EXISTS public.get_user_stats_ranking();
DROP FUNCTION IF EXISTS public.get_zone_stats();
DROP FUNCTION IF EXISTS public.get_weekly_cleanup_matrix(DATE);
DROP FUNCTION IF EXISTS public.get_mission_stats();
DROP FUNCTION IF EXISTS public.get_achievement_stats();
DROP FUNCTION IF EXISTS public.get_my_activity(INT);

-- =========================================================================
-- Zones catalog
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.zones (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  cleanliness_pct NUMERIC NOT NULL DEFAULT 60,
  waste_pct NUMERIC NOT NULL DEFAULT 40,
  status TEXT NOT NULL DEFAULT 'moderada',
  priority TEXT NOT NULL DEFAULT 'media',
  last_cleaned_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.zones TO authenticated;
GRANT ALL ON public.zones TO service_role;

ALTER TABLE public.zones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Zones readable to authenticated" ON public.zones;
CREATE POLICY "Zones readable to authenticated" ON public.zones
  FOR SELECT TO authenticated USING (true);

DROP TRIGGER IF EXISTS trg_zones_updated_at ON public.zones;
CREATE TRIGGER trg_zones_updated_at
  BEFORE UPDATE ON public.zones
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.zones (code, name, cleanliness_pct, waste_pct, status, priority) VALUES
  ('bosque',    'Bosque UTMACH',       55, 45, 'moderada',   'media'),
  ('entrada',   'Entrada Principal',   70, 30, 'limpia',     'baja'),
  ('bloque5',   'Bloque 5',            40, 60, 'contaminada','alta'),
  ('gimnasio',  'Gimnasio',            65, 35, 'moderada',   'media'),
  ('comedores', 'Comedores',           35, 65, 'critica',    'critica')
ON CONFLICT (code) DO NOTHING;

-- =========================================================================
-- Zone cleanups
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.zone_cleanups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  zone_id UUID NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
  score INTEGER NOT NULL DEFAULT 0,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  waste_removed INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_zone_cleanups_zone ON public.zone_cleanups(zone_id);
CREATE INDEX IF NOT EXISTS idx_zone_cleanups_user ON public.zone_cleanups(user_id);
CREATE INDEX IF NOT EXISTS idx_zone_cleanups_date ON public.zone_cleanups(created_at);

GRANT SELECT, INSERT ON public.zone_cleanups TO authenticated;
GRANT ALL ON public.zone_cleanups TO service_role;

ALTER TABLE public.zone_cleanups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users insert own cleanups" ON public.zone_cleanups;
CREATE POLICY "Users insert own cleanups" ON public.zone_cleanups
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users see own cleanups" ON public.zone_cleanups;
CREATE POLICY "Users see own cleanups" ON public.zone_cleanups
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.zone_after_cleanup()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  removed NUMERIC := GREATEST(NEW.waste_removed, 1);
  drop_pct NUMERIC := LEAST(removed * 2, 40);
BEGIN
  UPDATE public.zones z
  SET waste_pct        = GREATEST(0, z.waste_pct - drop_pct),
      cleanliness_pct  = LEAST(100, z.cleanliness_pct + drop_pct),
      last_cleaned_at  = now(),
      status = CASE
        WHEN LEAST(100, z.cleanliness_pct + drop_pct) >= 80 THEN 'limpia'
        WHEN LEAST(100, z.cleanliness_pct + drop_pct) >= 55 THEN 'moderada'
        WHEN LEAST(100, z.cleanliness_pct + drop_pct) >= 30 THEN 'contaminada'
        ELSE 'critica'
      END,
      priority = CASE
        WHEN GREATEST(0, z.waste_pct - drop_pct) >= 70 THEN 'critica'
        WHEN GREATEST(0, z.waste_pct - drop_pct) >= 50 THEN 'alta'
        WHEN GREATEST(0, z.waste_pct - drop_pct) >= 25 THEN 'media'
        ELSE 'baja'
      END
  WHERE z.id = NEW.zone_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_zone_after_cleanup ON public.zone_cleanups;
CREATE TRIGGER trg_zone_after_cleanup
  AFTER INSERT ON public.zone_cleanups
  FOR EACH ROW EXECUTE FUNCTION public.zone_after_cleanup();

-- =========================================================================
-- Stats RPCs
-- =========================================================================
CREATE FUNCTION public.get_global_stats()
RETURNS JSON
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE result JSON;
BEGIN
  SELECT json_build_object(
    'total_users',                  (SELECT COUNT(*) FROM public.profiles),
    'total_points',                 (SELECT COALESCE(SUM(points), 0) FROM public.profiles),
    'avg_points',                   (SELECT ROUND(COALESCE(AVG(points), 0)) FROM public.profiles),
    'total_cleanups',               (SELECT COUNT(*) FROM public.zone_cleanups),
    'total_waste_removed',          (SELECT COALESCE(SUM(waste_removed), 0) FROM public.zone_cleanups),
    'total_missions_completed',     (SELECT COUNT(*) FROM public.game_sessions WHERE game_code <> 'limpieza_zonas'),
    'total_achievements_unlocked',  (SELECT COUNT(*) FROM public.user_achievements),
    'total_achievements_available', (SELECT COUNT(*) FROM public.achievements),
    'campus_cleanliness_pct',       (SELECT ROUND(COALESCE(AVG(cleanliness_pct), 0)) FROM public.zones),
    'avg_cleanups_per_day',         (SELECT ROUND(COALESCE((SELECT COUNT(*)::NUMERIC FROM public.zone_cleanups WHERE created_at >= now() - interval '30 days') / 30.0, 0), 2)),
    'avg_points_per_cleanup',       (SELECT ROUND(COALESCE(AVG(score), 0))::INT FROM public.zone_cleanups),
    'avg_cleanup_seconds',          (SELECT ROUND(COALESCE(AVG(duration_seconds), 0))::INT FROM public.zone_cleanups)
  ) INTO result;
  RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION public.get_global_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_global_stats() TO authenticated;

CREATE FUNCTION public.get_user_stats_ranking()
RETURNS TABLE (
  id UUID, username TEXT, full_name TEXT,
  points INTEGER, level INTEGER, experience INTEGER, streak INTEGER,
  cleanups_count BIGINT, missions_count BIGINT, achievements_count BIGINT,
  participation_pct NUMERIC
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  WITH totals AS (SELECT NULLIF(SUM(points), 0)::NUMERIC AS total FROM public.profiles)
  SELECT
    p.id, p.username, p.full_name, p.points, p.level, p.experience, p.streak,
    (SELECT COUNT(*) FROM public.zone_cleanups zc WHERE zc.user_id = p.id) AS cleanups_count,
    (SELECT COUNT(*) FROM public.game_sessions gs WHERE gs.user_id = p.id AND gs.game_code <> 'limpieza_zonas') AS missions_count,
    (SELECT COUNT(*) FROM public.user_achievements ua WHERE ua.user_id = p.id) AS achievements_count,
    ROUND(COALESCE(p.points::NUMERIC / (SELECT total FROM totals) * 100, 0), 1) AS participation_pct
  FROM public.profiles p
  ORDER BY p.points DESC
  LIMIT 100;
$$;
REVOKE ALL ON FUNCTION public.get_user_stats_ranking() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_user_stats_ranking() TO authenticated;

CREATE FUNCTION public.get_zone_stats()
RETURNS TABLE (
  id UUID, code TEXT, name TEXT,
  cleanliness_pct NUMERIC, waste_pct NUMERIC,
  status TEXT, priority TEXT, last_cleaned_at TIMESTAMPTZ,
  cleanups_count BIGINT, interventions_count BIGINT
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT z.id, z.code, z.name, z.cleanliness_pct, z.waste_pct, z.status, z.priority, z.last_cleaned_at,
    (SELECT COUNT(*) FROM public.zone_cleanups zc WHERE zc.zone_id = z.id),
    (SELECT COUNT(DISTINCT zc.user_id) FROM public.zone_cleanups zc WHERE zc.zone_id = z.id)
  FROM public.zones z ORDER BY z.name;
$$;
REVOKE ALL ON FUNCTION public.get_zone_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_zone_stats() TO authenticated;

CREATE FUNCTION public.get_weekly_cleanup_matrix(_week_start DATE DEFAULT NULL)
RETURNS TABLE (zone_id UUID, zone_name TEXT, day_offset INT, cleanups BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  WITH ws AS (SELECT COALESCE(_week_start, (date_trunc('week', now())::date)) AS start_date)
  SELECT z.id, z.name, d.day_offset::INT, COALESCE(COUNT(zc.id), 0)
  FROM public.zones z
  CROSS JOIN generate_series(0, 6) AS d(day_offset)
  LEFT JOIN public.zone_cleanups zc
    ON zc.zone_id = z.id
   AND zc.created_at::date = (SELECT start_date FROM ws) + d.day_offset
  GROUP BY z.id, z.name, d.day_offset
  ORDER BY z.name, d.day_offset;
$$;
REVOKE ALL ON FUNCTION public.get_weekly_cleanup_matrix(DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_weekly_cleanup_matrix(DATE) TO authenticated;

CREATE FUNCTION public.get_mission_stats()
RETURNS TABLE (
  game_code TEXT, plays BIGINT, successes BIGINT, failures BIGINT,
  success_pct NUMERIC, avg_seconds NUMERIC, avg_score NUMERIC
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT gs.game_code,
    COUNT(*),
    COUNT(*) FILTER (WHERE COALESCE((gs.metadata->>'success')::BOOLEAN, gs.score > 0)),
    COUNT(*) FILTER (WHERE NOT COALESCE((gs.metadata->>'success')::BOOLEAN, gs.score > 0)),
    ROUND(100.0 * COUNT(*) FILTER (WHERE COALESCE((gs.metadata->>'success')::BOOLEAN, gs.score > 0)) / NULLIF(COUNT(*), 0), 1),
    ROUND(AVG(gs.duration_seconds), 1),
    ROUND(AVG(gs.score), 1)
  FROM public.game_sessions gs
  WHERE gs.game_code <> 'limpieza_zonas'
  GROUP BY gs.game_code
  ORDER BY COUNT(*) DESC;
$$;
REVOKE ALL ON FUNCTION public.get_mission_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_mission_stats() TO authenticated;

CREATE FUNCTION public.get_achievement_stats()
RETURNS TABLE (
  id UUID, code TEXT, name TEXT, rarity TEXT, category TEXT,
  points INTEGER, unlocks BIGINT, unlock_pct NUMERIC
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  WITH total_users AS (SELECT NULLIF(COUNT(*), 0)::NUMERIC AS total FROM public.profiles)
  SELECT a.id, a.code, a.name, a.rarity, a.category, a.points,
    COUNT(ua.id),
    ROUND(COALESCE(COUNT(ua.id)::NUMERIC / (SELECT total FROM total_users) * 100, 0), 1)
  FROM public.achievements a
  LEFT JOIN public.user_achievements ua ON ua.achievement_id = a.id
  GROUP BY a.id
  ORDER BY COUNT(ua.id) DESC, a.name;
$$;
REVOKE ALL ON FUNCTION public.get_achievement_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_achievement_stats() TO authenticated;

CREATE FUNCTION public.get_my_activity(_limit INT DEFAULT 25)
RETURNS TABLE (kind TEXT, label TEXT, score INTEGER, created_at TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  (SELECT 'limpieza'::TEXT, z.name, zc.score, zc.created_at
   FROM public.zone_cleanups zc JOIN public.zones z ON z.id = zc.zone_id
   WHERE zc.user_id = auth.uid())
  UNION ALL
  (SELECT 'mision'::TEXT, gs.game_code, gs.score, gs.created_at
   FROM public.game_sessions gs
   WHERE gs.user_id = auth.uid() AND gs.game_code <> 'limpieza_zonas')
  UNION ALL
  (SELECT 'logro'::TEXT, a.name, a.points, ua.unlocked_at
   FROM public.user_achievements ua JOIN public.achievements a ON a.id = ua.achievement_id
   WHERE ua.user_id = auth.uid())
  ORDER BY created_at DESC
  LIMIT GREATEST(_limit, 0);
$$;
REVOKE ALL ON FUNCTION public.get_my_activity(INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_activity(INT) TO authenticated;
