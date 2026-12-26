import { useRef, useState } from "react";
import { db, isSample, type Log } from "../db.ts";
import { readBackup, toDay, type Unit } from "../log.ts";

type Props = { log: Log; unit: Unit; changeUnit: (unit: Unit) => void };

export function Settings({ log, unit, changeUnit }: Props) {
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");

  function save() {
    const exercises = log.exercises.filter(({ drawing }) => !drawing);
    const blob = new Blob([JSON.stringify({ exercises, sets: log.sets })], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `workout-log-${toDay(new Date())}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  }

  async function restore(chosen: File) {
    try {
      const backup = readBackup(await chosen.text());
      await db.transaction("rw", db.sets, db.exercises, async () => {
        await db.exercises.bulkPut(backup.exercises);
        await db.sets.bulkPut(backup.sets);
      });
      setMessage(`Restored ${backup.sets.length} sets.`);
    } catch {
      setMessage("That file could not be restored. Nothing was changed.");
    }
  }

  return (
    <>
      <h1>Settings</h1>
      <fieldset className="mt-3 flex items-center justify-between border-b border-line py-3">
        <legend className="float-left text-[1.1875rem] font-semibold">Weight unit</legend>
        <div className="ml-auto flex gap-2">
          {(["kg", "lbs"] as const).map((item) => (
            <label key={item} className="rounded-lg border border-line bg-white px-4 py-2 font-semibold text-soft has-checked:border-accent has-checked:bg-tint has-checked:text-accent has-focus-visible:outline-3">
              <input type="radio" name="unit" className="sr-only" checked={unit === item} onChange={() => changeUnit(item)} />
              {item}
            </label>
          ))}
        </div>
      </fieldset>
      <section className="border-b border-line py-4">
        <h2>Back up your log</h2>
        <p className="mt-1 text-soft">
          Your log is stored only on this device. Save a copy in case you lose
          it. Restoring adds the saved sets to the ones you have now.
        </p>
        <button type="button" className="button-main mt-3" onClick={save}>Save a backup file</button>
        <button type="button" className="button-line mt-3" onClick={() => file.current?.click()}>Restore from a file</button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          aria-label="Backup file"
          className="hidden"
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            if (chosen) void restore(chosen);
            event.target.value = "";
          }}
        />
        <p role="status" className="mt-2 text-accent">{message}</p>
      </section>
      {!isSample && (
        <section className="border-b border-line py-4">
          <h2>Sample log</h2>
          <p className="mt-1 text-soft">Try the app with made-up workouts. Your own log stays separate.</p>
          <a href="/?sample" className="button-line mt-3">Open the sample</a>
        </section>
      )}
      <section className="py-4">
        <h2>Drawings</h2>
        <p className="mt-1 text-soft">
          Exercise drawings by{" "}
          <a className="underline" href="https://github.com/everkinetic/data">Everkinetic</a>, resized, under{" "}
          <a className="underline" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
        </p>
      </section>
    </>
  );
}
