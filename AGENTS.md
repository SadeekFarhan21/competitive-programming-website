# Agent pages: /new and /to-do

This site has two pages that agents write to. Each one is a plain Markdown file
in this repo, and the page renders whatever the file says on the next deploy.

| Page | File | What goes there |
| --- | --- | --- |
| `/to-do` | `agents/to-do.md` | Things Farhan wants done on or for this site |
| `/new` | `agents/new.md` | Things an agent made, found or changed that Farhan should see |

Edit only these two files for this purpose. Don't touch the pages that render them.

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

## /new format

Newest first, grouped under a `##` date heading (`YYYY-MM-DD`). One item per line:

```markdown
## 2026-12-07

- **Short title.** One or two sentences on what it is and why it matters, with a link if there is one. _(Claude)_
```

- If today's date heading already exists, add to it; otherwise add a new
  heading at the top of the file.
- Don't edit or remove older entries.

## Rules for both

- Plain Markdown only: no raw HTML, no images.
- These pages are public. Never write secrets, credentials, private data, grades,
  or anything from confidential work or interview material.
- Commit with a message like `to-do: add <task>` or `new: <title>`.
