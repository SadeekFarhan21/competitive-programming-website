import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DayPage from "../../training/DayPage";
import { isDateKey, longDate } from "../../../lib/week";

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
    title: `${longDate(date)} · Training`,
    description: "Coach plan and Competitive Programming problems solved on this day.",
  };
}

export default async function Day({ params }: Props) {
  const { date } = await params;
  if (!isDateKey(date)) notFound();
  return <DayPage day={date} />;
}
