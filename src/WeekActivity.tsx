import { daysAfter, localDay, type Profile } from "./domain";
export function WeekActivity({ profile }: { profile: Profile }) {
  const days = Array.from({ length: 7 }, (_, i) =>
    daysAfter(localDay(), i - 6),
  );
  const totals = days.map((d) =>
    profile.problems.reduce(
      (n, p) => n + p.events.filter((e) => e.day === d).length,
      0,
    ),
  );
  const max = Math.max(1, ...totals);
  return (
    <div className="week-activity" aria-label="近七天练习">
      <small>练习 / 7D</small>
      <div>
        {days.map((d, i) => (
          <span
            key={d}
            tabIndex={0}
            title={d + " · " + totals[i] + " 次练习"}
            aria-label={d + " · " + totals[i] + " 次练习"}
            style={{ height: 3 + (19 * totals[i]) / max }}
          />
        ))}
      </div>
    </div>
  );
}
