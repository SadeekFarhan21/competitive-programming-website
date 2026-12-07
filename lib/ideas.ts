import { createClient } from "@supabase/supabase-js";
import { LIMITS } from "./idea-limits";

// Ideas for research, writing, algo and projects, in the Supabase ideas table
// (supabase/migrations/20261207000000_ideas.sql). Read with the publishable
// key; written only through submit_idea(), which checks the passcode.

export const IDEA_SITES = ["research", "writing", "algo", "projects"] as const;
export type IdeaSite = (typeof IDEA_SITES)[number];

export type Idea = {
  id: number;
  site: IdeaSite;
  title: string;
  body: string;
  author: string;
  created_at: string;
};

export type IdeaInput = {
  site: string;
  title: string;
  body: string;
  author: string;
  passcode: string;
};


const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const client =
  url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;

export function isIdeaSite(value: unknown): value is IdeaSite {
  return typeof value === "string" && (IDEA_SITES as readonly string[]).includes(value);
}

export async function listIdeas(site: IdeaSite): Promise<{ ideas: Idea[]; error: string | null }> {
  if (!client) return { ideas: [], error: "Ideas are not configured on this server." };
  const { data, error } = await client
    .from("ideas")
    .select("id, site, title, body, author, created_at")
    .eq("site", site)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) return { ideas: [], error: "Could not load ideas." };
  return { ideas: (data ?? []) as Idea[], error: null };
}

// Checks the fields, then submits. status is the HTTP status to answer with.
export async function submitIdea(
  raw: Partial<Record<keyof IdeaInput, unknown>>,
): Promise<{ idea: Idea | null; status: number; error: string | null }> {
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const input: IdeaInput = {
    site: text(raw.site),
    title: text(raw.title),
    body: text(raw.body),
    author: text(raw.author),
    passcode: typeof raw.passcode === "string" ? raw.passcode : "",
  };

  if (!isIdeaSite(input.site)) return fail(400, `site must be one of ${IDEA_SITES.join(", ")}.`);
  if (!input.title) return fail(400, "Give the idea a title.");
  if (input.title.length > LIMITS.title) return fail(400, `Keep the title under ${LIMITS.title} characters.`);
  if (input.body.length > LIMITS.body) return fail(400, `Keep the details under ${LIMITS.body} characters.`);
  if (input.author.length > LIMITS.author) return fail(400, `Keep the name under ${LIMITS.author} characters.`);
  if (!input.passcode) return fail(401, "Enter the passcode.");
  if (!client) return fail(503, "Ideas are not configured on this server.");

  const { data, error } = await client.rpc("submit_idea", {
    p_site: input.site,
    p_title: input.title,
    p_body: input.body,
    p_author: input.author,
    p_passcode: input.passcode,
  });
  if (error) {
    if (error.code === "28P01") return fail(401, "Wrong passcode.");
    if (error.code === "23514") return fail(400, "That idea doesn't fit the limits.");
    return fail(500, "Could not save the idea.");
  }
  return { idea: data as Idea, status: 201, error: null };
}

function fail(status: number, error: string) {
  return { idea: null, status, error };
}
