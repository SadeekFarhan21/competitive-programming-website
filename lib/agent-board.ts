import fs from "node:fs";
import path from "node:path";
import { renderMarkdown } from "./plans";

// The agent pages: agents/new.md and agents/to-do.md, written by agents and
// rendered at build time. See AGENTS.md for the format.

export type AgentBoard = "new" | "to-do";

export function agentBoardFile(board: AgentBoard): string {
  return `agents/${board}.md`;
}

export function readAgentBoard(board: AgentBoard): { html: string; empty: boolean } {
  let source = "";
  try {
    source = fs.readFileSync(path.join(process.cwd(), agentBoardFile(board)), "utf8");
  } catch {
    source = "";
  }
  // Headings alone (an empty "## Open") count as nothing yet
  const empty = !source.split(/\r?\n/).some((line) => line.trim() && !/^#{1,6}\s/.test(line.trim()));
  return { html: renderMarkdown(source), empty };
}
