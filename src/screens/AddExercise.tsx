import { useState } from "react";
import { db, type Log } from "../db.ts";
import { Drawing } from "../Drawing.tsx";
import { type Exercise, type Part, parts } from "../exercises.ts";
import { recentExercises } from "../log.ts";

export function AddExercise({ log, day }: { log: Log; day: string }) {
  const [search, setSearch] = useState("");
  const [part, setPart] = useState<Part>();
  const [failed, setFailed] = useState(false);
  const text = search.trim();
  const matches = log.exercises.filter(
    (exercise) =>
      (!part || exercise.part === part) &&
      `${exercise.name} ${exercise.part ?? ""}`.toLowerCase().includes(text.toLowerCase()),
  );
  const recent = recentExercises(log.sets)
    .slice(0, 6)
    .flatMap((id) => log.exercises.find((exercise) => exercise.id === id) ?? []);
  const exists = log.exercises.some(({ name }) => name.toLowerCase() === text.toLowerCase());

  // Replaces this screen, so that going back does not return to the list.
  const open = (id: string) => location.replace(`#/day/${day}/${id}`);

  async function create() {
    const id = crypto.randomUUID();
    try {
      await db.exercises.add({ id, name: text, ...(part && { part }) });
      open(id);
    } catch {
      setFailed(true);
    }
  }

  const list = (exercises: Exercise[]) => (
    <ul className="mt-2.5 grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-5">
      {exercises.map((exercise) => (
        <li key={exercise.id}>
          <button type="button" onClick={() => open(exercise.id)} className="w-full text-left text-sm leading-tight font-semibold active:opacity-60">
            <Drawing exercise={exercise} className="mb-1.5 h-24 w-full" />
            {exercise.name}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <div className="flex items-center justify-between">
        <h1>Add exercise</h1>
        <a href={`#/day/${day}`} className="py-2 font-semibold text-accent">Close</a>
      </div>
      <input
        type="search"
        aria-label="Search or name a new exercise"
        placeholder="Search, or name a new one"
        value={search}
        maxLength={60}
        onChange={(event) => setSearch(event.target.value)}
        className="mt-4 h-12 w-full rounded-xl border border-line bg-white px-3.5 text-base placeholder:text-soft"
      />
      <div role="group" aria-label="Body part" className="mt-3 flex flex-wrap gap-2">
        {[undefined, ...parts].map((item) => (
          <button
            key={item ?? "All"}
            type="button"
            aria-pressed={part === item}
            onClick={() => setPart(item)}
            className="h-11 rounded-lg border border-line bg-white px-3.5 font-semibold text-soft aria-pressed:border-accent aria-pressed:bg-tint aria-pressed:text-accent"
          >
            {item ?? "All"}
          </button>
        ))}
      </div>
      {text && !exists && (
        <button type="button" onClick={create} className="button-line mt-3">
          <span className="max-w-full truncate">Create “{text}”{part && ` in ${part}`}</span>
        </button>
      )}
      {failed && <p role="alert" className="mt-2 text-accent">That was not saved. Your phone may be out of space.</p>}
      {!text && !part && recent.length > 0 && (
        <>
          <h2 className="mt-5">Used recently</h2>
          {list(recent)}
        </>
      )}
      <h2 className="mt-6">{part ?? (text ? "Matches" : "All exercises")}</h2>
      {matches.length ? list(matches) : <p className="mt-2 text-soft">No exercise here yet.</p>}
    </>
  );
}
