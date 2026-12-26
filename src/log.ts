import { type Exercise, parts } from "./exercises.ts";

// Weights are always stored in kg. A date is a local day, such as 2026-12-27.
export type SetEntry = {
  id: string;
  date: string;
  exerciseId: string;
  weight: number;
  reps: number;
  at: number;
};

export type Unit = "kg" | "lbs";

const LBS_PER_KG = 2.2046226218;

export function toDay(date: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export function fromDay(day: string): Date {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
}

export function isDay(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    toDay(fromDay(value)) === value
  );
}

export function addDays(day: string, count: number): string {
  const date = fromDay(day);
  date.setDate(date.getDate() + count);
  return toDay(date);
}

/** The seven days of the week that contains the given day, from Monday. */
export function weekOf(day: string): string[] {
  const monday = addDays(day, -((fromDay(day).getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export function showDay(day: string, today: string): string {
  return fromDay(day).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: day.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
  });
}

export function showWeight(kg: number, unit: Unit): number {
  // Half pounds hide the rounding from kg, so 135 lbs comes back as 135.
  return unit === "kg"
    ? Math.round(kg * 100) / 100
    : Math.round(kg * LBS_PER_KG * 2) / 2;
}

export function toKg(weight: number, unit: Unit): number {
  return unit === "kg" ? weight : weight / LBS_PER_KG;
}

/** One set, such as "60 kg × 8", or "8 reps" when no weight was used. */
export function showSet({ weight, reps }: SetEntry, unit: Unit): string {
  const text = weight === 0 ? `${reps} reps` : `${showWeight(weight, unit)} ${unit} × ${reps}`;
  // Keeps one set on one line.
  return text.replaceAll(" ", "\u00a0");
}

/** "60 kg × 8, 8, 7" when the weight stays the same, or else every set. */
export function showSets(sets: SetEntry[], unit: Unit): string {
  const weight = sets[0]?.weight;
  if (sets.length < 2 || sets.some((set) => set.weight !== weight))
    return sets.map((set) => showSet(set, unit)).join(", ");
  const reps = sets.map((set) => set.reps).join(", ");
  return weight === 0 ? `${reps} reps` : `${showWeight(weight!, unit)} ${unit} × ${reps}`;
}

/** The sets of each exercise, in the order the exercises were first done. */
export function byExercise(sets: SetEntry[]): Map<string, SetEntry[]> {
  return Map.groupBy(
    sets.toSorted((a, b) => a.at - b.at),
    (set) => set.exerciseId,
  );
}

/** The sets from the latest day before the given one. */
export function lastTime(
  sets: SetEntry[],
  exerciseId: string,
  before: string,
): SetEntry[] {
  const earlier = sets.filter(
    (set) => set.exerciseId === exerciseId && set.date < before,
  );
  const day = earlier.reduce((max, set) => (set.date > max ? set.date : max), "");
  return earlier
    .filter((set) => set.date === day)
    .toSorted((a, b) => a.at - b.at);
}

/** The best set of each day, oldest first: the heaviest, then the most reps. */
export function bestByDay(sets: SetEntry[], exerciseId: string): SetEntry[] {
  const best = new Map<string, SetEntry>();
  for (const set of sets) {
    if (set.exerciseId !== exerciseId) continue;
    const current = best.get(set.date);
    if (
      !current ||
      set.weight > current.weight ||
      (set.weight === current.weight && set.reps > current.reps)
    )
      best.set(set.date, set);
  }
  return [...best.values()].toSorted((a, b) => a.date.localeCompare(b.date));
}

/** The heaviest set, then the most reps. The first day wins when they are equal. */
export function record(best: SetEntry[]): SetEntry | undefined {
  return best.toSorted((a, b) => b.weight - a.weight || b.reps - a.reps || a.date.localeCompare(b.date))[0];
}

/** Exercise ids, the most recently used first. */
export function recentExercises(sets: SetEntry[]): string[] {
  const latest = sets.toSorted((a, b) =>
    a.date === b.date ? b.at - a.at : b.date.localeCompare(a.date),
  );
  return [...new Set(latest.map((set) => set.exerciseId))];
}

export type Backup = {
  exercises: Exercise[];
  sets: SetEntry[];
};

export function isAmount(value: unknown, min: number): value is number {
  return typeof value === "number" && value >= min && value <= 2000;
}

/** Reads a backup file, and throws when any part of it is not valid. */
export function readBackup(text: string): Backup {
  const data = JSON.parse(text) as Partial<Backup> | null;
  const isText = (value: unknown): value is string =>
    typeof value === "string" && value.length > 0 && value.length <= 100;
  if (!data || !Array.isArray(data.exercises) || !Array.isArray(data.sets))
    throw new Error("Not a workout log backup");
  return {
    exercises: data.exercises.map((exercise) => {
      if (!isText(exercise?.id) || !isText(exercise.name))
        throw new Error("Invalid exercise");
      const { id, name } = exercise;
      const part = parts.find((item) => item === exercise.part);
      return part ? { id, name, part } : { id, name };
    }),
    sets: data.sets.map((set) => {
      if (
        !isText(set?.id) ||
        !isText(set.exerciseId) ||
        !isDay(set.date) ||
        !isAmount(set.weight, 0) ||
        !isAmount(set.reps, 1) ||
        !Number.isInteger(set.reps) ||
        !Number.isFinite(set.at)
      )
        throw new Error("Invalid set");
      const { id, date, exerciseId, weight, reps, at } = set;
      return { id, date, exerciseId, weight, reps, at };
    }),
  };
}
