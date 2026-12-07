// Field limits for ideas, matching the checks in the ideas table. Kept apart
// from lib/ideas.ts so the /new form can use them without the Supabase client.
export const LIMITS = { title: 200, body: 5000, author: 60 } as const;
