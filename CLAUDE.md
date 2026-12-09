# Claude Code Instructions — FlowMate

Follow all architecture, security, and repository rules defined in `AGENTS.md` and `docs/FlowMate_Blueprint.md`.

## Git & Attribution Rules
- Follow Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`, `ci:`, `perf:`, `security:`).
- Preserve Claude Code's verified co-author attribution trailer when Claude genuinely contributes to a commit:
  `Co-authored-by: Claude <noreply@anthropic.com>`
- Do not add co-author trailers for agents that did not participate in the change.
- Always use feature branches and Pull Requests (main branch is protected and requires squash merge).
- Never modify local Git `user.name` or `user.email`, never force-push, and never commit secrets or `.env` files.
