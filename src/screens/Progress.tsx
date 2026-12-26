import type { Log } from "../db.ts";
import { bestByDay, fromDay, recentExercises, showDay, showSets, showWeight, type Unit } from "../log.ts";

type Props = { log: Log; unit: Unit; today: string; exerciseId: string };

export function Progress({ log, unit, today, exerciseId }: Props) {
  const used = recentExercises(log.sets);
  const id = used.includes(exerciseId) ? exerciseId : used[0];
  if (!id)
    return (
      <>
        <h1>Progress</h1>
        <p className="mt-3 text-soft">Save a set, and you’ll see how each exercise changes over time.</p>
      </>
    );

  const best = bestByDay(log.sets, id);
  const weighted = best.some((set) => set.weight > 0);
  const label = weighted ? unit : "reps";
  const points = best.map((set) => ({ day: set.date, value: weighted ? showWeight(set.weight, unit) : set.reps }));
  const top = Math.max(...points.map(({ value }) => value));
  const change = Math.round((points.at(-1)!.value - points[0]!.value) * 100) / 100;

  return (
    <>
      <h1>Progress</h1>
      <select
        aria-label="Exercise"
        value={id}
        onChange={(event) => location.replace(`#/progress/${event.target.value}`)}
        className="mt-4 h-12 w-full rounded-xl border border-line bg-white px-3 text-base font-semibold"
      >
        {used.map((item) => (
          <option key={item} value={item}>
            {log.exercises.find((exercise) => exercise.id === item)?.name ?? "Unknown exercise"}
          </option>
        ))}
      </select>
      <p className="mt-5 text-soft">{weighted ? "Heaviest set" : "Most reps in a set"}</p>
      <p className="text-[2.125rem] leading-tight font-bold tracking-tight">{top} {label}</p>
      {points.length > 1 ? (
        <>
          <p className="text-soft">
            {change === 0 ? "No change" : `${change > 0 ? "Up" : "Down"} ${Math.abs(change)} ${label}`} since {showDay(points[0]!.day, today)}
          </p>
          <Chart points={points} label={label} today={today} />
        </>
      ) : (
        <p className="text-soft">Your chart will start after one more workout.</p>
      )}
      <h2 className="mt-6">Best set of each day</h2>
      <ul>
        {best.toReversed().slice(0, 30).map((set) => (
          <li key={set.id} className="flex justify-between border-b border-line py-3.5">
            {showDay(set.date, today)}
            <b>{showSets([set], unit)}</b>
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
