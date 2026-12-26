import { useState } from "react";
import type { Log } from "../db.ts";
import { addDays, byExercise, showDay, showSets, type Unit, weekOf } from "../log.ts";

type Props = { log: Log; unit: Unit; today: string; finished?: string };

export function Home({ log, unit, today, finished }: Props) {
  const [shown, setShown] = useState(20);
  const byDay = Map.groupBy(log.sets, (set) => set.date);
  const days = [...byDay.keys()].sort().reverse();
  const names = new Map(log.exercises.map(({ id, name }) => [id, name]));
  const week = weekOf(today);
  const count = (list: string[]) => list.filter((day) => byDay.has(day)).length;
  const thisWeek = count(week);
  const saved = finished ? byDay.get(finished) : undefined;
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

  return (
    <>
      <h1>Home</h1>
      {saved && (
        <p role="status" className="mt-3.5 rounded-[10px] bg-tint px-3.5 py-3">
          <b className="text-accent">Workout saved.</b>{" "}
          {plural(byExercise(saved).size, "exercise")}, {plural(saved.length, "set")}
        </p>
      )}
      <p className="mt-3.5">
        <span className="text-[2.125rem] font-bold tracking-tight">{thisWeek}</span>{" "}
        {thisWeek === 1 ? "workout" : "workouts"} this week{" "}
        <span className="text-soft">
          ({count(weekOf(addDays(today, -7)))} last week)
        </span>
      </p>
      <ul className="mt-3 grid grid-cols-7 text-center text-sm text-soft">
        {week.map((day) => (
          <li key={day} className={day === today ? "font-bold text-ink" : ""}>
            <span aria-hidden="true">{showDay(day, day)[0]}</span>
            <span
              aria-hidden="true"
              className={`mx-auto mt-1 block size-7.5 rounded-full border-[1.5px] ${
                byDay.has(day) ? "border-accent bg-accent"
                : day === today ? "border-accent"
                : "border-line"
              }`}
            />
            <span className="sr-only">
              {showDay(day, today)}: {byDay.has(day) ? "workout" : "no workout"}
            </span>
          </li>
        ))}
      </ul>
      <a href="#/day" className="button-main mt-5">
        {byDay.has(today) ? "Continue today’s workout" : "Start today’s workout"}
      </a>

      <h2 className="mt-7">Your workouts</h2>
      {days.length === 0 && (
        <p className="mt-2 text-soft">
          Nothing here yet. Your first workout will show up after you save a set.
        </p>
      )}
      <ul>
        {days.slice(0, shown).map((day) => (
          <li key={day} className="border-b border-line">
            <a href={`#/day/${day}`} className="block py-4 active:bg-tint">
              <h3 className="flex justify-between text-[1.0625rem] font-semibold">
                {showDay(day, today)}
                <span className="text-base text-accent">Edit</span>
              </h3>
              {[...byExercise(byDay.get(day)!)].map(([id, sets]) => (
                <p key={id} className="mt-2 leading-snug">
                  {names.get(id) ?? "Unknown exercise"}
                  <span className="block text-soft">{showSets(sets, unit)}</span>
                </p>
              ))}
            </a>
          </li>
        ))}
      </ul>
      {days.length > shown && (
        <button type="button" className="button-line mt-5" onClick={() => setShown(shown + 20)}>
          Show older workouts
        </button>
      )}
    </>
  );
}
