import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useProfile() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["profile", "me"],
    queryFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return null;
      const { data, error } = await supabase.from("profiles").select("*").eq("id", userData.user.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const updateMut = useMutation({
    mutationFn: async (patch: Partial<{ points: number; experience: number; level: number; streak: number; profile_frame: string; avatar_url: string }>) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("No user");
      const { error } = await supabase.from("profiles").update(patch).eq("id", userData.user.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile"] }),
  });

  const addPointsMut = useMutation({
    mutationFn: async (points: number) => {
      const current = query.data;
      if (!current) return;
      const newPoints = current.points + points;
      const newXp = current.experience + points;
      const newLevel = Math.max(1, Math.floor(newXp / 500) + 1);
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("No user");
      const { error } = await supabase.from("profiles")
        .update({ points: newPoints, experience: newXp, level: newLevel })
        .eq("id", userData.user.id);
      if (error) throw error;
      return { points: newPoints, level: newLevel, leveledUp: newLevel > current.level };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile"] }),
  });

  return { profile: query.data, isLoading: query.isLoading, update: updateMut.mutateAsync, addPoints: addPointsMut.mutateAsync };
}
