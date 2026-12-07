import type { Metadata } from "next";
import AgentBoardPage from "../AgentBoardPage";

export const metadata: Metadata = {
  title: "To-do",
  description: "Things I want done on this site, open first.",
};

// Built from agents/to-do.md on each deploy
export const dynamic = "force-static";

export default function ToDoPage() {
  return (
    <AgentBoardPage
      board="to-do"
      title="To-do"
      intro="Things I want done on this site, open first"
    />
  );
}
