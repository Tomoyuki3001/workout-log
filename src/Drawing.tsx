import type { Exercise } from "./exercises.ts";

/** The drawing of an exercise, or its first letter when there is none. */
export function Drawing({ exercise, className }: { exercise?: Exercise; className: string }) {
  const box = `${className} rounded-[10px] border border-line bg-white`;
  return exercise?.drawing ? (
    <img src={`/exercises/${exercise.id}.webp`} alt="" className={`${box} object-contain p-1`} />
  ) : (
    <span aria-hidden="true" className={`${box} grid place-items-center text-2xl font-semibold text-soft`}>
      {exercise?.name[0]?.toUpperCase() ?? "?"}
    </span>
  );
}
