import { supabase } from "../lib/supabase";

export async function getPlayerProgress() {
  const { data, error } = await supabase
    .from("player_progress")
    .select("total_xp")
    .maybeSingle();

  if (error) throw error;

  return data?.total_xp ?? 0;
}

export async function getPlayerStats() {
  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;

  const user = authData.user;

  if (!user) {
    throw new Error("Sign in to view your progress.");
  }

  const { data, error } = await supabase
    .from("player_progress")
    .select(
      "total_xp, strength_points, intelligence_points, discipline_points, endurance_points, charisma_points, creativity_points",
    )
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw error;

  return {
    displayName: user.user_metadata?.display_name ?? "Adventurer",
    email: user.email ?? "",
    totalXp: data?.total_xp ?? 0,
    attributes: [
      {
        name: "Strength",
        points: data?.strength_points ?? 0,
      },
      {
        name: "Intelligence",
        points: data?.intelligence_points ?? 0,
      },
      {
        name: "Discipline",
        points: data?.discipline_points ?? 0,
      },
      {
        name: "Endurance",
        points: data?.endurance_points ?? 0,
      },
      {
        name: "Charisma",
        points: data?.charisma_points ?? 0,
      },
      {
        name: "Creativity",
        points: data?.creativity_points ?? 0,
      },
    ],
  };
}