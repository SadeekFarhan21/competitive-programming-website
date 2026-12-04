import Nav from "../Nav";
import { getDayView } from "../../lib/training-data";
import { longDate, weekRange, weekStart } from "../../lib/week";
import { PeriodNav, PlanCard, SectionTitle, SolvedList, StatCards, UpsolveList } from "./components";

export default async function DayPage({ day }: { day: string }) {
  const view = await getDayView(day);
  const isToday = day === view.today;
  const monday = weekStart(day);
  const dayHref = (d: string) => (d === view.today ? "/day" : `/day/${d}`);

  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6">
      <Nav current="/week" />
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            {isToday ? "Today · " : ""}
            {longDate(day)}
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            Part of the week of{" "}
            <a
              href={monday === weekStart(view.today) ? "/week" : `/week/${monday}`}
              className="text-neutral-200 underline decoration-white/30 underline-offset-4 hover:decoration-white"
            >
              {weekRange(monday)}
            </a>
            {view.weeklyPlanTitle && <> · {view.weeklyPlanTitle}</>}
          </p>
        </div>
        <PeriodNav
          prev={dayHref(view.prevDay)}
          next={view.nextDay ? dayHref(view.nextDay) : null}
          current="/day"
          prevLabel="Previous day"
          nextLabel="Next day"
          currentLabel="Today"
          isCurrent={isToday}
        />
      </header>

      <section aria-label="Daily plan">
        <PlanCard slot={view.plan} kind="daily" />
      </section>

      <section className="mt-8">
        <SectionTitle>Progress</SectionTitle>
        <StatCards stats={view.stats} />
      </section>

      <section className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <SectionTitle>Solved {isToday ? "today" : "this day"}</SectionTitle>
          <SolvedList solved={view.stats.solved} meta={view.meta} showDay={false} empty="Nothing accepted on this day." />
        </div>
        <div>
          <SectionTitle aside="Attempted, not accepted this day">Upsolve</SectionTitle>
          <UpsolveList items={view.stats.upsolve} empty="No unsolved attempts on this day." />
        </div>
      </section>
    </main>
  );
}
