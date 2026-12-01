import type { Metadata } from "next";
import WeekPage from "../training/WeekPage";
import { todayKey, weekStart } from "../../lib/week";

export const metadata: Metadata = {
  title: "This Week · Training",
  description: "This week's coach plan and Competitive Programming progress: problems solved, acceptance, and daily activity.",
};

// Regenerate at most once a minute, like the other submission-backed pages
export const revalidate = 60;

export default function ThisWeek() {
  return <WeekPage monday={weekStart(todayKey())} />;
}
