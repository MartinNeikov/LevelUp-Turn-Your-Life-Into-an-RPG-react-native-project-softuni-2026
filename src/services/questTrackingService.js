import { supabase } from "../lib/supabase";

const TRACKED_TYPES = ["steps", "distance", "duration"];

export function getSofiaDate() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}

export function getTrackingKey(questId, questDate = null) {
  return questDate
    ? `daily:${questDate}:${questId}`
    : `personal:${questId}`;
}

function isTrackedQuest(quest) {
  return (
    quest?.attribute === "Endurance" &&
    TRACKED_TYPES.includes(quest.target_type) &&
    Number.isSafeInteger(quest.target_value) &&
    quest.target_value > 0
  );
}

function createTrackingEntry(quest, status, questDate = null) {
  return {
    key: getTrackingKey(quest.id, questDate),
    questId: quest.id,
    questDate,
    title: quest.title,
    targetType: quest.target_type,
    targetValue: quest.target_value,
    startedAt: status.started_at,
    savedProgress: Math.min(
      quest.target_value,
      Math.max(0, Number(status.progress_value) || 0),
    ),
  };
}

export async function getActiveTrackedQuests() {
  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;

  const user = authData.user;

  if (!user) {
    throw new Error("Sign in to track quests.");
  }

  const today = getSofiaDate();

  const [personalResult, dailyResult] = await Promise.all([
    supabase
      .from("quests")
      .select(
        "id, title, attribute, target_type, target_value, started_at, progress_value",
      )
      .eq("owner_id", user.id)
      .eq("attribute", "Endurance")
      .in("target_type", TRACKED_TYPES)
      .not("started_at", "is", null)
      .is("completed_at", null),

    supabase
      .from("daily_quests")
      .select(
        `
          quest_id,
          quest_date,
          started_at,
          progress_value,
          quests!inner(
            id,
            title,
            attribute,
            target_type,
            target_value
          )
        `,
      )
      .eq("user_id", user.id)
      .eq("quest_date", today)
      .not("started_at", "is", null)
      .is("completed_at", null),
  ]);

  if (personalResult.error) throw personalResult.error;
  if (dailyResult.error) throw dailyResult.error;

  const personalQuests = (personalResult.data ?? [])
    .filter(isTrackedQuest)
    .map((quest) => createTrackingEntry(quest, quest));

  const dailyQuests = (dailyResult.data ?? [])
    .filter((entry) => isTrackedQuest(entry.quests))
    .map((entry) =>
      createTrackingEntry(entry.quests, entry, entry.quest_date),
    );

  return [...personalQuests, ...dailyQuests];
}