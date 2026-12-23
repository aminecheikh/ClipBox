# ClipBox agent setup: design

Status: approved in conversation on 2026-12-23.

## Why

ClipBox is a free web app for a friend group spread across many countries. It
first settles when everyone is free for a summer trip and where to go, and may
later grow into photo albums, collages and more. One developer builds it with
Claude Code. This document covers only the coding setup. The app gets its own
design.

## Goals

- Claude knows what ClipBox is, how it should feel, and what must stay true.
- TypeScript mistakes are caught before Claude ends a turn.
- Secret files cannot be edited by accident.
- The useful backend and frontend skills are available in this repo.

## Non-goals

- Choosing the framework, database or host. Only TypeScript is settled.
- Changing the global `~/.claude` configuration.
- Deployment and CI.

## Anti-goals

- Process that slows down one person.
- Hooks that are noisy or get in the way before there is any code.

## Approaches

1. **Setup inside this repo (picked).** Versioned with the code and leaves other
   projects alone. It has to work alongside the global hooks.
2. **Extend the global setup.** Reusable, but changes every other project.
3. **Multi-agent pipeline.** More review, but too much for one developer.

## Design

### CLAUDE.md

- Product: availability and destination voting first, other features later.
- Tone: intuitive, simple, funny, wholesome, goofy, quirky.
- Look: cheerful pixel art, inspired by krillion.io but in daylight.
- Constraints: free to run, and usable from anywhere in the world.
- Architecture: a solid base that can take new features. Clear boundaries are
  the aim. Changing existing code is fine when it gives a better design.

### One-developer rules

- Small, focused pull requests that the developer merges.
- Logic is written test-first. Purely visual work is not.
- Playful decoration, such as drifting clouds and sprites, is allowed here even
  though the global design rules discourage it.

### Hooks

| When | What |
|------|------|
| Before an edit | Block edits to `.env`, key and credential files. Allow `.env.example`. |
| After an edit | Format the file with Prettier. |
| Before a turn ends | Run types, lint and tests if code changed during that turn. |

The last two do nothing until the project has the tools installed. The final
check must not trap Claude in an endless loop, and must not push it to edit the
developer's unfinished work. Hooks follow Claude into a worktree of this repo.

### Skills

- On: `api-design`, `backend-patterns`, `database-migrations`,
  `security-review`, `e2e-testing`, `animate`, `choreograph`, `prototype`.
- Already available: `frontend-design`, `break-ui`.
- Off here: `design-taste-frontend`, which targets polished company sites.

## Left to the builder

- Hook file layout, the exact secret-file patterns, and how hooks are tested.
