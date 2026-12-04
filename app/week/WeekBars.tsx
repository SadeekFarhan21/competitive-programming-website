const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type Day = {
  date: string;
  submissions: number;
  solved: number;
};

export default function WeekBars({ days }: { days: Day[] }) {
  const max = Math.max(1, ...days.map((day) => day.submissions));

  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-4">
      <div className="flex h-40 items-end gap-2 sm:gap-3">
        {days.map((day, index) => {
          const height = (day.submissions / max) * 100;
          return (
            <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex h-28 w-full items-end justify-center">
                <div
                  className="w-full max-w-[2.5rem] rounded-t bg-emerald-500/80 transition"
                  style={{ height: `${day.submissions === 0 ? 2 : Math.max(height, 6)}%` }}
                  title={`${day.date}: ${day.submissions} submissions, ${day.solved} solved`}
                />
              </div>
              <div className="text-center">
                <div className="text-xs font-medium text-neutral-300">{DAY_NAMES[index]}</div>
                <div className="text-[10px] tabular-nums text-neutral-500">
                  {day.submissions}
                  {day.solved > 0 ? ` · ${day.solved} AC` : ""}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
