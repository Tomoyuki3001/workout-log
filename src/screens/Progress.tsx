import type { Log } from "../db.ts";
import { Drawing } from "../Drawing.tsx";
import { bestByDay, byExercise, fromDay, recentExercises, record, showDay, showSet, showSets, showWeight, type Unit } from "../log.ts";

type Props = { log: Log; unit: Unit; today: string; exerciseId: string };

export function Progress({ log, unit, today, exerciseId }: Props) {
  const used = recentExercises(log.sets);
  if (used.includes(exerciseId)) return <Exercise log={log} unit={unit} today={today} exerciseId={exerciseId} />;

  const sets = byExercise(log.sets);
  return (
    <>
      <h1>Progress</h1>
      {used.length === 0 && (
        <p className="mt-3 text-soft">Save a set, and you’ll see how each exercise changes over time.</p>
      )}
      <ul className="mt-4 grid gap-3">
        {used.map((id) => {
          const exercise = log.exercises.find((item) => item.id === id);
          const best = bestByDay(log.sets, id);
          const top = record(best)!;
          const last = best.at(-1)!.date;
          return (
            <li key={id}>
              <a href={`#/progress/${id}`} className="flex gap-3.5 rounded-xl border border-line bg-white p-3 active:bg-tint">
                <Drawing exercise={exercise} className="size-20 shrink-0" />
                <span className="min-w-0 flex-1 leading-snug">
                  <b className="block text-[1.0625rem] wrap-anywhere">{exercise?.name ?? "Unknown exercise"}</b>
                  <span className="mt-1 block">
                    <span className="text-sm text-soft">{top.weight > 0 ? "Heaviest" : "Most reps"}, {showDay(top.date, today).slice(5)}</span>
                    <b className="block text-accent">{showSet(top, unit)}</b>
                  </span>
                  <span className="mt-1 block">
                    <span className="text-sm text-soft">Last time, {showDay(last, today).slice(5)}</span>
                    <span className="block">{showSets(sets.get(id)!.filter((set) => set.date === last), unit)}</span>
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Exercise({ log, unit, today, exerciseId }: Props) {
  const exercise = log.exercises.find((item) => item.id === exerciseId);
  const best = bestByDay(log.sets, exerciseId);
  const top = record(best)!;
  const weighted = top.weight > 0;
  const label = weighted ? unit : "reps";
  const points = best.map((set) => ({ day: set.date, value: weighted ? showWeight(set.weight, unit) : set.reps }));
  const change = Math.round((points.at(-1)!.value - points[0]!.value) * 100) / 100;
  const days = Map.groupBy(byExercise(log.sets).get(exerciseId)!, (set) => set.date);

  return (
    <>
      <a href="#/progress" className="-my-2 inline-block py-2 font-semibold text-accent">‹ All exercises</a>
      <div className="mt-3 flex items-center gap-4">
        <Drawing exercise={exercise} className="size-28 shrink-0" />
        <h1 className="min-w-0 wrap-anywhere">{exercise?.name ?? "Unknown exercise"}</h1>
      </div>
      <div className="mt-4 rounded-[10px] bg-tint px-3.5 py-3">
        <p><b className="text-accent">{weighted ? "Heaviest" : "Most reps"}</b>, {showDay(top.date, today)}</p>
        <p className="text-[1.75rem] leading-tight font-bold tracking-tight">{showSet(top, unit)}</p>
      </div>
      {points.length > 1 ? (
        <>
          <h2 className="mt-6">{weighted ? "Heaviest set of each day" : "Most reps of each day"}</h2>
          <p className="text-soft">
            {change === 0 ? "No change" : `${change > 0 ? "Up" : "Down"} ${Math.abs(change)} ${label}`} since {showDay(points[0]!.day, today)}
          </p>
          <Chart points={points} label={label} today={today} />
        </>
      ) : (
        <p className="mt-3 text-soft">Your chart will start after one more workout.</p>
      )}
      <h2 className="mt-6">Every workout</h2>
      <ul>
        {best.toReversed().map(({ date }) => (
          <li key={date} className="border-b border-line py-3 leading-snug">
            <span className="flex justify-between gap-3 text-soft">
              {showDay(date, today)}
              {date === top.date && <b className="text-accent">{weighted ? "Heaviest" : "Most reps"}</b>}
            </span>
            <span className="font-semibold">{showSets(days.get(date)!, unit)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function Chart({ points, label, today }: { points: { day: string; value: number }[]; label: string; today: string }) {
  const values = points.map(({ value }) => value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const pad = Math.max((high - low) * 0.15, 1);
  const from = fromDay(points[0]!.day).getTime();
  const to = fromDay(points.at(-1)!.day).getTime();
  const x = (day: string) => 52 + ((fromDay(day).getTime() - from) / (to - from)) * 286;
  const y = (value: number) => 180 - ((value - low + pad) / (high - low + pad * 2)) * 165;
  const line = points.map(({ day, value }) => `${x(day)},${y(value)}`).join(" ");

  return (
    <svg viewBox="0 0 350 212" className="mt-3 w-full" role="img" aria-label={`From ${values[0]} to ${values.at(-1)} ${label}`}>
      {[...new Set([low, high])].map((value) => (
        <g key={value}>
          <line x1="46" x2="346" y1={y(value)} y2={y(value)} className="stroke-line" />
          <text x="0" y={y(value) + 5} className="fill-soft text-sm">{value}</text>
        </g>
      ))}
      <polyline points={line} className="fill-none stroke-accent" strokeWidth="2.5" strokeLinejoin="round" />
      {points.length <= 40 && points.map(({ day, value }) => <circle key={day} cx={x(day)} cy={y(value)} r="3.5" className="fill-accent" />)}
      <text x="46" y="208" className="fill-soft text-sm">{showDay(points[0]!.day, today).slice(5)}</text>
      <text x="346" y="208" textAnchor="end" className="fill-soft text-sm">{showDay(points.at(-1)!.day, today).slice(5)}</text>
    </svg>
  );
}
