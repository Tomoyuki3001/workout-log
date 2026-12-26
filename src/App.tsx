import { useEffect, useState, useSyncExternalStore } from "react";
import { isSample, useLog } from "./db.ts";
import { isDay, toDay, type Unit } from "./log.ts";
import { AddExercise } from "./screens/AddExercise.tsx";
import { Day } from "./screens/Day.tsx";
import { Home } from "./screens/Home.tsx";
import { Progress } from "./screens/Progress.tsx";
import { Settings } from "./screens/Settings.tsx";

const tabs = [
  { name: "Home", href: "#/" },
  { name: "Today", href: "#/day" },
  { name: "Progress", href: "#/progress" },
  { name: "Settings", href: "#/settings" },
];

function useHash() {
  return useSyncExternalStore(
    (changed) => {
      addEventListener("hashchange", changed);
      return () => removeEventListener("hashchange", changed);
    },
    () => location.hash,
  );
}

/** Today's date, checked again whenever the app comes back to the screen. */
function useToday() {
  const [today, setToday] = useState(() => toDay(new Date()));
  useEffect(() => {
    const check = () => setToday(toDay(new Date()));
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, []);
  return today;
}

export function App() {
  const [, screen = "", first = "", second] = useHash().split("/");
  const today = useToday();
  const { log, failed } = useLog();
  const [unit, setUnit] = useState<Unit>(() =>
    localStorage.getItem("unit") === "lbs" ? "lbs" : "kg",
  );
  const day = isDay(first) && first <= today ? first : today;

  useEffect(() => {
    scrollTo(0, 0);
  }, [screen, first]);

  function changeUnit(next: Unit) {
    localStorage.setItem("unit", next);
    setUnit(next);
  }

  function show() {
    if (failed)
      return (
        <p className="pt-10">
          Your log could not be opened. Check that this browser is allowed to
          store data, and that it is not in private mode.
        </p>
      );
    if (!log) return null;
    if (screen === "day")
      return (
        <Day key={day} log={log} unit={unit} day={day} today={today} openId={second} />
      );
    if (screen === "add") return <AddExercise log={log} day={day} />;
    if (screen === "progress")
      return <Progress log={log} unit={unit} today={today} exerciseId={first} />;
    if (screen === "settings")
      return <Settings unit={unit} changeUnit={changeUnit} log={log} />;
    return (
      <Home
        log={log}
        unit={unit}
        today={today}
        finished={screen === "finished" ? day : undefined}
      />
    );
  }

  const current =
    screen === "progress" ? "Progress"
    : screen === "settings" ? "Settings"
    : (screen === "day" || screen === "add") && day === today ? "Today"
    : "Home";

  return (
    <div className="mx-auto max-w-2xl px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+7rem)] md:pt-24 md:pb-16">
      {isSample && (
        <p className="mb-5 flex items-center justify-between gap-3 rounded-xl bg-ink px-4 py-2.5 text-white">
          This is a sample log.
          <a href="/" className="py-1 font-semibold underline">
            Open my own
          </a>
        </p>
      )}
      <main>{show()}</main>
      <nav className="fixed inset-x-0 bottom-0 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:top-0 md:bottom-auto md:border-t-0 md:border-b">
        <ul className="mx-auto grid max-w-2xl grid-cols-4">
          {tabs.map(({ name, href }) => (
            <li key={name}>
              <a
                href={href}
                aria-current={name === current ? "page" : undefined}
                className="grid h-17 place-items-center border-t-3 border-transparent text-[0.9375rem] font-semibold text-soft aria-[current]:border-accent aria-[current]:text-accent md:h-15 md:border-t-0 md:border-b-3"
              >
                {name}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
