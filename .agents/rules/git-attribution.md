---
description: Enforce Conventional Commits, branch safety, and truthful AI co-author attribution across FlowMate commits and PRs.
---

# Git Workflow & AI Attribution Rules

1. **Branch & PR Safety:** Always use a dedicated branch (never push directly to `main` or force-push). Respect the repository's squash-merge PR ruleset and keep Git `user.name` / `user.email` unchanged.
2. **Conventional Commits:** Prefix every commit with `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`, `ci:`, `perf:`, or `security:`.
3. **Truthful AI Attribution:**
   - Only add `Co-authored-by: Claude <noreply@anthropic.com>` when Claude genuinely contributed.
   - Only add `Co-authored-by: Codex <noreply@openai.com>` when OpenAI Codex genuinely contributed.
   - Never falsely attribute Gemini/Antigravity-only changes to Claude or Codex.
4. **Squash Merge Check:** Remind the user to keep applicable `Co-authored-by:` trailers in the GitHub squash-merge commit message.
