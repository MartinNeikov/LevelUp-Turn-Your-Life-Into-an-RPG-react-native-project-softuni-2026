import { supabase } from "../lib/supabase";

export async function startWalkingQuest(questId, questDate = null) {
  const { data, error } = await supabase.rpc("start_walking_quest", {
    p_quest_id: questId,
    p_quest_date: questDate,
  });

  if (error) throw error;

  return data;
}

export async function saveWalkingProgress(
  questId,
  progress,
  questDate = null,
) {
  if (
    !Number.isSafeInteger(progress) ||
    progress < 0 ||
    progress > 2147483647
  ) {
    throw new Error("Walking progress must be a non-negative integer.");
  }

  const { data, error } = await supabase.rpc("save_walking_progress", {
    p_quest_id: questId,
    p_progress: progress,
    p_quest_date: questDate,
  });

  if (error) throw error;

  return data;
}

export async function completeWalkingQuest(questId, questDate = null) {
  const { data, error } = await supabase.rpc("complete_walking_quest", {
    p_quest_id: questId,
    p_quest_date: questDate,
  });

  if (error) throw error;

  return data;
}