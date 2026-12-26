import { useState } from "react";
import { db, type Log } from "../db.ts";
import { Drawing } from "../Drawing.tsx";
import { byExercise, isAmount, isDay, lastTime, type SetEntry, showDay, showSet, showSets, showWeight, toKg, type Unit } from "../log.ts";

type Props = { log: Log; unit: Unit; day: string; today: string; openId?: string };

export function Day({ log, unit, day, today, openId }: Props) {
  const done = byExercise(log.sets.filter((set) => set.date === day));
  const known = log.exercises.some(({ id }) => id === openId);
  const ids = [...done.keys()];
  if (openId && known && !done.has(openId)) ids.push(openId);
  const open = openId && ids.includes(openId) ? openId : ids.at(-1);

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1>{day === today ? "Today" : showDay(day, today)}</h1>
        <input
          type="date"
          aria-label="Workout date"
          value={day}
          max={today}
          onChange={(event) => {
            const next = event.target.value;
            if (isDay(next) && next <= today) location.hash = `#/day/${next}`;
          }}
          className="h-11 rounded-xl border border-line bg-white px-2.5 text-soft"
        />
      </div>
      {ids.length === 0 && (
        <p className="mt-5 text-soft">Choose an exercise to start this workout.</p>
      )}
      {ids.map((id) => {
        const exercise = log.exercises.find((item) => item.id === id);
        const sets = done.get(id) ?? [];
        const name = exercise?.name ?? "Unknown exercise";
        return (
          <section key={id} className="mt-6">
            {id === open ? (
              <>
                <div className="flex items-center gap-3">
                  <Drawing exercise={exercise} className="size-16 shrink-0" />
                  <h2>{name}</h2>
                </div>
                <Sets key={unit} sets={sets} last={lastTime(log.sets, id, day)} unit={unit} day={day} exerciseId={id} today={today} />
              </>
            ) : (
              <a href={`#/day/${day}/${id}`} className="flex items-center gap-3 active:bg-tint">
                <Drawing exercise={exercise} className="size-16 shrink-0" />
                <span>
                  <h2>{name}</h2>
                  <span className="text-soft">{showSets(sets, unit)}</span>
                </span>
              </a>
            )}
          </section>
        );
      })}
      <a href={`#/add/${day}`} className={`mt-7 ${ids.length ? "button-line" : "button-main"}`}>
        Add exercise
      </a>
      {done.size > 0 && (
        <>
          <a href={`#/finished/${day}`} className="mt-3 grid min-h-13.5 place-items-center rounded-xl bg-ink px-4 text-lg font-semibold text-white active:opacity-80">
            {day === today ? "Finish workout" : "Done"}
          </a>
          <p className="mt-2 text-center text-sm text-soft">Each set is saved as you go.</p>
        </>
      )}
    </>
  );
}

type SetsProps = { sets: SetEntry[]; last: SetEntry[]; unit: Unit; day: string; today: string; exerciseId: string };

function Sets({ sets, last, unit, day, today, exerciseId }: SetsProps) {
  // The next set starts from the same set last time, since each one can differ.
  const suggest = (index: number, previous?: SetEntry) => last[index] ?? previous ?? last.at(-1);
  const start = suggest(sets.length, sets.at(-1));
  const [weight, setWeight] = useState(String(start ? showWeight(start.weight, unit) : unit === "kg" ? 20 : 45));
  const [reps, setReps] = useState(String(start?.reps ?? 10));
  const [editing, setEditing] = useState<string>();
  const [failed, setFailed] = useState(false);

  const w = weight === "" ? NaN : Number(weight);
  const r = Number(reps);
  const valid = isAmount(w, 0) && isAmount(r, 1) && Number.isInteger(r);
  const position = sets.findIndex((set) => set.id === editing);

  function fill(set?: SetEntry) {
    if (!set) return;
    setWeight(String(showWeight(set.weight, unit)));
    setReps(String(set.reps));
  }

  function stopEditing() {
    setEditing(undefined);
    fill(suggest(sets.length, sets.at(-1)));
  }

  /** Makes the change, then fills in the set that comes after it. */
  async function run(change: () => Promise<unknown>, next: SetEntry[]) {
    try {
      await change();
      setFailed(false);
      setEditing(undefined);
      fill(suggest(next.length, next.at(-1)));
    } catch {
      setFailed(true);
    }
  }

  function save() {
    const values = { weight: toKg(w, unit), reps: r };
    if (position >= 0)
      return run(
        () => db.sets.update(editing!, values),
        sets.map((set) => (set.id === editing ? { ...set, ...values } : set)),
      );
    // Ask the browser not to clear the log when the phone runs low on space.
    void navigator.storage?.persist?.();
    const set = { id: crypto.randomUUID(), date: day, exerciseId, at: Date.now(), ...values };
    return run(() => db.sets.add(set), [...sets, set]);
  }

  return (
    <>
      {(last.length > 0 || sets.length > 0) && (
        <table className="mt-3.5 w-full text-left text-[1.0625rem]">
          <thead className="text-sm text-soft">
            <tr>
              <th scope="col" className="w-9 pb-1.5 font-normal">Set</th>
              {last[0] && (
                <th scope="col" className="pb-1.5 font-normal">Last time, {showDay(last[0].date, today).slice(5)}</th>
              )}
              <th scope="col" className="pb-1.5 font-normal">{day === today ? "Today" : "This day"}</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: Math.max(last.length, sets.length + 1) }, (_, i) => {
              const set = sets[i];
              const active = position >= 0 ? i === position : i === sets.length;
              return (
                <tr key={i} className={`h-12 border-t border-line ${active ? "bg-tint" : ""}`}>
                  <th scope="row" className="pl-2 font-normal text-soft">{i + 1}</th>
                  {last[0] && <td>{last[i] ? showSet(last[i], unit) : ""}</td>}
                  <td>
                    {set ? (
                      <button
                        type="button"
                        aria-label={`Edit set ${i + 1}, ${showSet(set, unit)}`}
                        onClick={() => {
                          setEditing(set.id);
                          fill(set);
                        }}
                        className="flex h-12 w-full items-center justify-between pr-2 text-left font-semibold"
                      >
                        {showSet(set, unit)}
                        <span aria-hidden="true" className="text-base text-accent">Edit</span>
                      </button>
                    ) : (
                      active && <span className="text-accent">Now</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Stepper label={unit} name="Weight" value={weight} step={unit === "kg" ? 2.5 : 5} min={0} change={setWeight} />
        <Stepper label="reps" name="Reps" value={reps} step={1} min={1} change={setReps} />
      </div>
      {!valid && <p className="mt-2 text-accent">Enter a weight of 0 or more, and at least 1 rep.</p>}
      {failed && <p role="alert" className="mt-2 text-accent">That was not saved. Your phone may be out of space.</p>}
      <button type="button" disabled={!valid} onClick={save} className="button-main mt-3 disabled:opacity-40">
        {position >= 0 ? `Update set ${position + 1}` : `Save set ${sets.length + 1}`}
      </button>
      {position >= 0 && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button type="button" className="button-line" onClick={() => run(() => db.sets.delete(editing!), sets.filter((set) => set.id !== editing))}>
            Delete set {position + 1}
          </button>
          <button type="button" className="button-line" onClick={stopEditing}>
            Cancel
          </button>
        </div>
      )}
    </>
  );
}

type StepperProps = { label: string; name: string; value: string; step: number; min: number; change: (value: string) => void };

function Stepper({ label, name, value, step, min, change }: StepperProps) {
  const move = (by: number) => change(String(Math.max(min, Math.round(((Number(value) || 0) + by) * 100) / 100)));
  const button = "grid h-full place-items-center text-[1.6rem] text-accent active:bg-tint";
  return (
    <div className="grid h-16 grid-cols-[3rem_1fr_3rem] items-center overflow-hidden rounded-xl border border-line bg-white text-center">
      <button type="button" aria-label={`Less ${name.toLowerCase()}`} className={button} onClick={() => move(-step)}>−</button>
      <label className="text-sm leading-none text-soft">
        <input
          aria-label={name}
          inputMode="decimal"
          value={value}
          onFocus={(event) => event.target.select()}
          onChange={(event) => change(event.target.value.replace(",", ".").replace(/[^\d.]/g, ""))}
          className="block w-full text-center text-[1.45rem] font-bold text-ink"
        />
        {label}
      </label>
      <button type="button" aria-label={`More ${name.toLowerCase()}`} className={button} onClick={() => move(step)}>+</button>
    </div>
  );
}
