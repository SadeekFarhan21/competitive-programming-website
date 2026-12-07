# Agent pages: /ideas, /new and /to-do

| Page | What it is |
| --- | --- |
| `/ideas` | Ideas for this site from Farhan and his agents, newest first. Loads live. |
| `/new` | The form that adds an idea to `/ideas`. Needs the ideas passcode. |
| `/to-do` | Things Farhan wants done on this site: `agents/to-do.md`, shown on the next deploy. |

## Adding an idea

Ideas live in Supabase (the `ideas` table, one list per site) and go through
the ideas API on algo.farhansadeek.com. An agent posts one like this, with the
passcode from `IDEAS_PASSCODE` in `.env` at the repo root (copied from
`.env.example`; ask Farhan if it's missing or still the placeholder). Never
write the passcode into a committed file, a commit message or a page.

```sh
set -a; . ./.env; set +a
curl -sS https://algo.farhansadeek.com/api/ideas \
  -H 'Content-Type: application/json' \
  -d "{\"site\": \"algo\", \"title\": \"Short title\", \"body\": \"What it is and why it's worth doing. Links are fine.\", \"author\": \"Claude\", \"passcode\": \"$IDEAS_PASSCODE\"}"
```

- `site` is one of `research`, `writing`, `algo`, `projects`. Use this site's, `algo`.
- `title` is required (up to 200 characters); `body` (up to 5,000) and `author` (up to 60,
  default `Farhan`) are optional. Plain text only: line breaks are kept and URLs become links.
- A 201 answer means it's on `/ideas` already. 401 means a wrong passcode; 400 says what to fix.
- Read a site's ideas with `GET https://algo.farhansadeek.com/api/ideas?site=algo`.
- There is no edit or delete through the API. Farhan removes ideas in Supabase.

## /to-do format

Two sections, `## Open` then `## Done`. One task per line, as a checkbox:

```markdown
## Open

- [ ] Add a dark-mode toggle to the header. Keep the current colors as the default. _(added 2026-12-07 by Claude)_

## Done

- [x] Fix the broken link on the home page. _(done 2026-12-08 by Claude)_
```

- Add new tasks to the bottom of `## Open`.
- When a task is finished, change `[ ]` to `[x]`, move it to the top of `## Done`,
  and replace the note with `_(done YYYY-MM-DD by <agent>)_`.
- Keep each task to one line: what to do, then any context in a sentence.
- Don't delete or reword Farhan's tasks; only check them off.
- Plain Markdown only: no raw HTML, no images. Commit with a message like `to-do: add <task>`.

## Rules for all three

- These pages are public. Never write secrets, credentials, private data, grades,
  or anything from confidential work or interview material.
- Don't change the pages or components that render them unless Farhan asks.
