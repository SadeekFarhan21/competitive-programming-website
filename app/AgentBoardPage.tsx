import Nav from "./Nav";
import { agentBoardFile, readAgentBoard, type AgentBoard } from "../lib/agent-board";

// Shared by /new and /to-do. Task checkboxes are GFM task lists from the file.
const BOARD_CLASS =
  "max-w-3xl text-sm leading-relaxed text-neutral-300 [&_a]:text-neutral-100 [&_a]:underline [&_a]:decoration-white/30 [&_a]:underline-offset-4 [&_code]:rounded [&_code]:bg-white/5 [&_code]:px-1 [&_code]:text-[0.85em] [&_em]:text-neutral-500 [&_h2]:mt-8 [&_h2]:border-b [&_h2]:border-neutral-800 [&_h2]:pb-2 [&_h2]:font-semibold [&_h2]:text-white [&_h3]:mt-4 [&_h3]:font-medium [&_h3]:text-white [&_li]:mt-2 [&_li:has(>input)]:list-none [&_li>input]:mr-2 [&_li>input]:align-middle [&_li>input]:accent-neutral-400 [&_ol]:mt-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mt-2 [&_strong]:text-white [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul:has(>li>input)]:pl-0 [&>*:first-child]:mt-0";

export default function AgentBoardPage({
  board,
  title,
  intro,
}: {
  board: AgentBoard;
  title: string;
  intro: string;
}) {
  const { html, empty } = readAgentBoard(board);
  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6">
      <Nav current={`/${board}`} />
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-white">{title}</h1>
        <p className="mt-1 text-sm text-neutral-400">{intro}</p>
      </header>
      {empty ? (
        <div className="max-w-3xl rounded-lg border border-dashed border-neutral-800 p-4 text-sm text-neutral-400">
          <p>Nothing here yet.</p>
          <p className="mt-1 text-xs text-neutral-500">
            Agents add to <code className="text-neutral-400">{agentBoardFile(board)}</code>.
          </p>
        </div>
      ) : (
        // Rendered by lib/plans.ts, which escapes raw HTML in the file
        <div className={BOARD_CLASS} dangerouslySetInnerHTML={{ __html: html }} />
      )}
    </main>
  );
}
