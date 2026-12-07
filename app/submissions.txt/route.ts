import { getSubmissions } from "../../lib/store";

export const dynamic = "force-dynamic";

// Plain-text version of /submissions.json: one row per submission, newest first.
export async function GET() {
  const submissions = (await getSubmissions()).sort((a, b) => b.epoch - a.epoch);
  const header = ["#", "Submitted (UTC)", "Judge", "Problem", "Verdict", "Language", "Runtime", "URL"];
  const rows = submissions.map((s, i) =>
    [
      String(i + 1),
      new Date(s.epoch * 1000).toISOString().replace("T", " ").slice(0, 19),
      s.platform,
      s.problem,
      s.verdict,
      s.language ?? "-",
      s.runtimeMs == null ? "-" : `${s.runtimeMs} ms`,
      s.url ?? "",
    ].map((cell) => cell.replace(/\s+/g, " ").trim())
  );
  const widths = header.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
  const line = (cells: string[]) => cells.map((c, i) => c.padEnd(widths[i])).join(" | ").trimEnd();
  const rule = widths.map((w) => "-".repeat(w)).join("-+-");
  const accepted = submissions.filter((s) => s.ac).length;
  const platforms = [...new Set(submissions.map((s) => s.platform))];
  const byPlatform = platforms
    .map((platform) => `${platform}: ${submissions.filter((s) => s.platform === platform).length}`)
    .join(" | ");
  const text = [
    "Competitive Programming Submissions",
    "JSON version: /submissions.json",
    `Submissions: ${submissions.length} | Accepted: ${accepted} | ${byPlatform}`,
    "Rows are ordered newest first. Runtime is as reported by each judge.",
    "",
    line(header),
    rule,
    ...rows.map(line),
    "",
  ].join("\n");

  return new Response(text, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": 'inline; filename="submissions.txt"',
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=60",
    },
  });
}
