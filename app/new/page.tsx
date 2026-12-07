import type { Metadata } from "next";
import AgentBoardPage from "../AgentBoardPage";

export const metadata: Metadata = {
  title: "New",
  description: "What my agents made, found or changed on this site, newest first.",
};

// Built from agents/new.md on each deploy
export const dynamic = "force-static";

export default function NewPage() {
  return (
    <AgentBoardPage
      board="new"
      title="New"
      intro="What my agents made, found or changed, newest first"
    />
  );
}
