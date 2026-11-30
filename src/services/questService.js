import { supabase } from "../lib/supabase";

export async function getQuests() {
  const { data, error } = await supabase
    .from("quests")
    .select("id, title, description, attribute, xp, target_type, target_value")
    .order("title");

  if (error) throw error;

  return data;
}

export async function getQuestById(questId) {
  const { data, error } = await supabase
    .from("quests")
    .select(
      "id, title, description, attribute, xp, target_type, target_value, owner_id, started_at, completed_at, progress_value",
    )
    .eq("id", questId)
    .single();

  if (error) throw error;

  return data;
}

export async function getDailyQuests() {
  const { data: dailyQuests, error: dailyError } =
    await supabase.rpc("get_daily_quests");

  if (dailyError) throw dailyError;
  if (dailyQuests.length === 0) return [];

  const questIds = dailyQuests.map((entry) => entry.quest_id);

  const { data: quests, error: questsError } = await supabase
    .from("quests")
    .select("id, title, attribute, xp")
    .in("id", questIds);

  if (questsError) throw questsError;

  const questsById = new Map(quests.map((quest) => [quest.id, quest]));

  return dailyQuests.map((entry) => {
    const quest = questsById.get(entry.quest_id);

    return {
      ...entry,
      title: quest?.title ?? "Quest",
      attribute: quest?.attribute,
      xp: quest?.xp,
    };
  });
}

export async function getDailyQuestStatus(questId, questDate) {
  const { data, error } = await supabase
    .from("daily_quests")
    .select("started_at, completed_at, progress_value")
    .eq("quest_id", questId)
    .eq("quest_date", questDate)
    .maybeSingle();

  if (error) throw error;

  return data;
}

export async function completeDailyQuest(questId, questDate) {
  const { data, error } = await supabase.rpc("complete_daily_quest", {
    p_quest_id: questId,
    p_quest_date: questDate,
  });

  if (error) throw error;

  return data;
}

export async function createPersonalQuest({
  title,
  description,
  attribute,
  targetType = null,
  targetValue = null,
}) {
  validateQuestTarget(attribute, targetType, targetValue);

  const user = await getCurrentUser();

  const { error } = await supabase.from("quests").insert({
    title: title.trim(),
    description: description.trim(),
    attribute,
    owner_id: user.id,
    xp: 10,
    target_type: targetType,
    target_value: targetValue,
  });

  if (error) throw error;
}

export async function getPersonalQuests() {
  const user = await getCurrentUser();

  const { data, error } = await supabase
    .from("quests")
    .select("id, title, attribute, xp, started_at")
    .eq("owner_id", user.id)
    .is("completed_at", null)
    .order("title")
    .order("id");

  if (error) throw error;

  return data;
}

export async function getFinishedQuests() {
  const user = await getCurrentUser();
  const now = new Date();

  const dateParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);

  const { year, month, day } = Object.fromEntries(
    dateParts.map(({ type, value }) => [type, value]),
  );

  const today = new Date(
    Date.UTC(Number(year), Number(month) - 1, Number(day)),
  );

  const firstDay = new Date(today);
  firstDay.setUTCDate(firstDay.getUTCDate() - 6);

  const personalCutoff = new Date(
    now.getTime() - 24 * 60 * 60 * 1000,
  ).toISOString();

  const [dailyResult, personalResult] = await Promise.all([
    supabase
      .from("daily_quests")
      .select(
        "quest_id, quest_date, completed_at, xp_awarded, quests(title, attribute)",
      )
      .eq("user_id", user.id)
      .not("completed_at", "is", null)
      .gte("quest_date", firstDay.toISOString().slice(0, 10))
      .lte("quest_date", today.toISOString().slice(0, 10))
      .order("completed_at", { ascending: false }),

    supabase
      .from("quests")
      .select("id, title, attribute, xp, completed_at")
      .eq("owner_id", user.id)
      .not("completed_at", "is", null)
      .gte("completed_at", personalCutoff)
      .order("completed_at", { ascending: false }),
  ]);

  if (dailyResult.error) throw dailyResult.error;
  if (personalResult.error) throw personalResult.error;

  const dailyQuests = dailyResult.data.map(
    ({ quests: quest, ...entry }) => ({
      ...entry,
      title: quest?.title ?? "Quest",
      attribute: quest?.attribute,
      xp: entry.xp_awarded,
      source: "daily",
    }),
  );

  const personalQuests = personalResult.data.map((quest) => ({
    ...quest,
    source: "personal",
  }));

  return [...dailyQuests, ...personalQuests].sort(
    (first, second) =>
      new Date(second.completed_at).getTime() -
      new Date(first.completed_at).getTime(),
  );
}

export async function startPersonalQuest(questId) {
  const { data, error } = await supabase.rpc("start_personal_quest", {
    p_quest_id: questId,
  });

  if (error) throw error;

  return data;
}

export async function completePersonalQuest(questId) {
  const { data, error } = await supabase.rpc("complete_personal_quest", {
    p_quest_id: questId,
  });

  if (error) throw error;

  return data;
}

export async function updatePersonalQuest(
  questId,
  {
    title,
    description,
    attribute,
    targetType = null,
    targetValue = null,
  },
) {
  validateQuestTarget(attribute, targetType, targetValue);

  const { data, error } = await supabase
    .from("quests")
    .update({
      title: title.trim(),
      description: description.trim(),
      attribute,
      target_type: targetType,
      target_value: targetValue,
    })
    .eq("id", questId)
    .not("owner_id", "is", null)
    .is("started_at", null)
    .is("completed_at", null)
    .select("id")
    .maybeSingle();

  if (error) throw error;

  if (!data) {
    throw new Error("This quest is no longer available to edit.");
  }
}

export async function deletePersonalQuest(questId) {
  const { data, error } = await supabase
    .from("quests")
    .delete()
    .eq("id", questId)
    .not("owner_id", "is", null)
    .is("started_at", null)
    .is("completed_at", null)
    .select("id")
    .maybeSingle();

  if (error) throw error;

  if (!data) {
    throw new Error("This quest is no longer available to delete.");
  }
}

async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();

  if (error) throw error;

  if (!data.user) {
    throw new Error("Please sign in to access your quests.");
  }

  return data.user;
}

function validateQuestTarget(attribute, targetType, targetValue) {
  if (targetType === null && targetValue === null) {
    return;
  }

  if (attribute !== "Endurance") {
    throw new Error(
      "Steps, distance, and walking time are available only for Endurance.",
    );
  }

  if (!["steps", "distance", "duration"].includes(targetType)) {
    throw new Error("Choose a valid quest type.");
  }

  if (
    !Number.isSafeInteger(targetValue) ||
    targetValue < 1 ||
    targetValue > 2147483647
  ) {
    throw new Error("Enter a valid positive whole number for the goal.");
  }
}