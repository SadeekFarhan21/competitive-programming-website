import { NextResponse, type NextRequest } from "next/server";
import { isIdeaSite, listIdeas, submitIdea, IDEA_SITES } from "../../../lib/ideas";

// The ideas API for all four sites (research, writing, algo, projects).
//   GET  /api/ideas?site=research      → { ideas: [...] }, newest first
//   POST /api/ideas  { site, title, body?, author?, passcode } → 201 { idea }
// The other sites call it from the browser, so their origins get CORS
// headers; agents can call it directly (see AGENTS.md).

export const dynamic = "force-dynamic";

const ORIGINS = new Set([
  ...IDEA_SITES.map((site) => `https://${site}.farhansadeek.com`),
  "https://www.farhansadeek.com",
]);

function cors(request: NextRequest): Record<string, string> {
  const origin = request.headers.get("origin");
  const allowed = origin && (ORIGINS.has(origin) || /^http:\/\/localhost:\d+$/.test(origin));
  return allowed
    ? {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "86400",
        Vary: "Origin",
      }
    : { Vary: "Origin" };
}

export function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: cors(request) });
}

export async function GET(request: NextRequest) {
  const site = request.nextUrl.searchParams.get("site");
  const headers = { ...cors(request), "Cache-Control": "no-store" };
  if (!isIdeaSite(site)) {
    return NextResponse.json({ error: `site must be one of ${IDEA_SITES.join(", ")}.` }, { status: 400, headers });
  }
  const { ideas, error } = await listIdeas(site);
  return NextResponse.json(error ? { ideas, error } : { ideas }, { status: error ? 502 : 200, headers });
}

export async function POST(request: NextRequest) {
  const headers = { ...cors(request), "Cache-Control": "no-store" };
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send the idea as JSON." }, { status: 400, headers });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Send the idea as JSON." }, { status: 400, headers });
  }
  const { idea, status, error } = await submitIdea(body as Record<string, unknown>);
  return NextResponse.json(error ? { error } : { idea }, { status, headers });
}
