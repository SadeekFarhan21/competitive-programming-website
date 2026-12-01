import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import WeekPage from "../../training/WeekPage";
import { isDateKey, weekRange, weekStart } from "../../../lib/week";

type Props = { params: Promise<{ date: string }> };

export const revalidate = 60;

// Rendered on first request, then cached and revalidated
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { date } = await params;
  if (!isDateKey(date)) return {};
  return {
    title: `Week of ${weekRange(weekStart(date))} · Training`,
    description: "Coach plan and Competitive Programming progress for the week.",
  };
}

export default async function Week({ params }: Props) {
  const { date } = await params;
  if (!isDateKey(date)) notFound();
  const monday = weekStart(date);
  if (monday !== date) redirect(`/week/${monday}`);
  return <WeekPage monday={monday} />;
}
