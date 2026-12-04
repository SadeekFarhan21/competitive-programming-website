import Nav from "../Nav";
import { getWeekView } from "../../lib/training-data";
import { weekRange } from "../../lib/week";
import {
  ActivityBars,
  Breakdowns,
  DayCard,
  PeriodNav,
  PlanCard,
  SectionTitle,
  SolvedList,
  StatCards,
  UpsolveList,
} from "./components";

export default async function WeekPage({ monday }: { monday: string }) {
  const view = await getWeekView(monday);
  const isCurrent = monday === view.currentMonday;
  const { stats } = view;

  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6">
      <Nav current="/week" />
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            {isCurrent ? "This week" : "Week"} · {weekRange(monday)}
          </h1>
          <p className="mt-1 text-sm text-neutral-400">Coach plan and Competitive Programming progress, Monday to Sunday, Eastern Time</p>
        </div>
        <PeriodNav
          prev={`/week/${view.prevMonday}`}
          next={view.nextMonday ? (view.nextMonday === view.currentMonday ? "/week" : `/week/${view.nextMonday}`) : null}
          current="/week"
          prevLabel="Previous week"
          nextLabel="Next week"
          currentLabel="This week"
          isCurrent={isCurrent}
        />
      </header>

      <section aria-label="Weekly plan">
        <PlanCard slot={view.plan} kind="weekly" />
      </section>

      <section className="mt-8">
        <SectionTitle aside="Change vs the previous week">Progress</SectionTitle>
        <StatCards stats={stats} previous={view.previous} />
        <div className="mt-3">
          <ActivityBars stats={stats} today={view.today} />
        </div>
        <div className="mt-3">
          <Breakdowns stats={stats} ratings={view.ratings} tags={view.tags} />
        </div>
      </section>

      <section className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <SectionTitle aside={stats.solved.length > 0 ? `${stats.newSolves} for the first time` : undefined}>
            Solved this week
          </SectionTitle>
          <SolvedList solved={stats.solved} meta={view.meta} empty="Nothing accepted this week yet." />
        </div>
        <div>
          <SectionTitle aside="Attempted this week, not accepted">Upsolve</SectionTitle>
          <UpsolveList items={stats.upsolve} empty="No unsolved attempts this week." />
        </div>
      </section>

      <section className="mt-8">
        <SectionTitle>Days</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {view.days.map((d) => (
            <DayCard key={d.day} day={d.day} plan={d.plan} stats={d.stats} today={view.today} />
          ))}
        </div>
      </section>
    </main>
  );
}
