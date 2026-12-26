import Dexie, { type EntityTable, liveQuery } from "dexie";
import { useEffect, useState } from "react";
import { builtIn, type Exercise } from "./exercises.ts";
import { addDays, type SetEntry, toDay } from "./log.ts";

// The sample log has its own database, so it never mixes with the real one.
export const isSample = new URLSearchParams(location.search).has("sample");

const db = new Dexie(isSample ? "workout-log-sample" : "workout-log") as Dexie & {
  sets: EntityTable<SetEntry, "id">;
  exercises: EntityTable<Exercise, "id">;
};
db.version(1).stores({ sets: "id", exercises: "id" });
export { db };

if (isSample) db.on("ready", addSample);

async function addSample() {
  if ((await db.sets.count()) > 0) return;
  const today = toDay(new Date());
  const plan: [string, number, number][][] = [
    [["bench-press", 40, 2.5], ["barbell-squat", 60, 5], ["seated-cable-rows", 35, 2.5]],
    [["barbell-shoulder-press", 25, 2.5], ["pull-ups", 0, 0]],
    [["leg-press", 100, 5], ["crunches", 0, 0]],
  ];
  const sets: SetEntry[] = [];
  for (let i = 0; i < 24; i++) {
    const date = addDays(today, -2 * (24 - i));
    plan[i % 3]!.forEach(([exerciseId, start, step], order) => {
      const weight = start + step * Math.floor(i / 6);
      // Heavier in each set, with fewer reps.
      [10, 8, 5 + (i % 3)].forEach((reps, n) =>
        sets.push({
          id: crypto.randomUUID(),
          date,
          exerciseId,
          weight: weight + step * 2 * n,
          reps,
          at: order * 10 + n,
        }),
      );
    });
  }
  await db.sets.bulkAdd(sets);
}

export type Log = { sets: SetEntry[]; exercises: Exercise[] };

export function useLog(): { log?: Log; failed: boolean } {
  const [log, setLog] = useState<Log>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const query = liveQuery(async () => ({
      sets: await db.sets.toArray(),
      exercises: [...(await db.exercises.toArray()), ...builtIn],
    }));
    const subscription = query.subscribe({
      next: setLog,
      error: () => setFailed(true),
    });
    return () => subscription.unsubscribe();
  }, []);
  return { log, failed };
}
