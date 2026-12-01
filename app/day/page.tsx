import type { Metadata } from "next";
import DayPage from "../training/DayPage";
import { todayKey } from "../../lib/week";

export const metadata: Metadata = {
  title: "Today · Training",
  description: "Today's coach plan and every Competitive Programming problem solved today.",
};

export const revalidate = 60;

export default function Today() {
  return <DayPage day={todayKey()} />;
}
