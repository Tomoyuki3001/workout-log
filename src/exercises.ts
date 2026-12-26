export const parts = ["Chest", "Back", "Legs", "Shoulders", "Arms", "Core"] as const;
export type Part = (typeof parts)[number];

/** An exercise that someone added has no drawing, and may have no part. */
export type Exercise = { id: string; name: string; part?: Part; drawing?: boolean };

// Each id is also the file name of its drawing.
const names: Record<Part, Record<string, string>> = {
  Chest: {
    "bench-press": "Bench press",
    "bench-press-dumbbell": "Dumbbell bench press",
    "incline-bench-press": "Incline bench press",
    "machine-bench-press": "Chest press machine",
    "butterfly-machine": "Butterfly machine",
    "cable-crossover": "Cable crossover",
    "chest-dips": "Chest dip",
    "push-ups": "Push-up",
  },
  Back: {
    "barbell-dead-lifts": "Deadlift",
    "pull-ups": "Pull-up",
    "chin-ups": "Chin-up",
    "wide-grip-lat-pull-down": "Lat pulldown",
    "seated-cable-rows": "Cable row",
    "barbell-row": "Barbell row",
  },
  Legs: {
    "barbell-squat": "Squat",
    "leg-press": "Leg press",
    "leg-extensions": "Leg extension",
    "lying-leg-curl-machine": "Lying leg curl",
    "seated-leg-curl": "Seated leg curl",
    "dumbbell-lunges": "Dumbbell lunge",
    "romanian-dead-lift": "Romanian deadlift",
    "standing-calf-raises-using-machine": "Calf raise machine",
  },
  Shoulders: {
    "barbell-shoulder-press": "Shoulder press",
    "dumbbell-shoulder-press": "Dumbbell shoulder press",
    "seated-shoulder-press-machine": "Shoulder press machine",
    "lateral-dumbbell-raises": "Lateral raise",
    "barbell-shrugs": "Shrug",
  },
  Arms: {
    "bicep-curls-with-barbell": "Barbell curl",
    "biceps-curl-with-dumbbell": "Dumbbell curl",
    "bicep-hammer-curl-with-dumbbell": "Hammer curl",
    "preacher-curl-with-barbell": "Preacher curl",
    "triceps-pushdown-with-cable": "Triceps pushdown",
    "lying-triceps-press-with-barbell": "Skull crusher",
  },
  Core: {
    "crunches": "Crunch",
    "flat-bench-leg-raises": "Leg raise",
  },
};

export const builtIn: Exercise[] = parts.flatMap((part) =>
  Object.entries(names[part]).map(([id, name]) => ({ id, name, part, drawing: true })),
);
