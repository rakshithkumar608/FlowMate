---
description: Shared repository engineering, Git commit, and AI contributor attribution rules for FlowMate.
---

# FlowMate Agent Instructions

Read `docs/FlowMate_Blueprint.md` and the active phase specification in `docs/phases/` before making changes.

## Repository & Branch Rules
- Never commit directly to `main`, never force-push, and never rewrite published history.
- Always work on a dedicated feature/fix/chore branch and merge via Pull Request (`squash` merge enforced on `main`).
- Never commit `.env`, secrets, tokens, or `node_modules/`.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` (as applicable) before requesting review.

## Conventional Commits
Use the following prefixes with a clear, meaningful subject line:
- `feat:` New features
- `fix:` Bug fixes
- `docs:` Documentation changes
- `refactor:` Code restructuring
- `test:` Testing changes
- `chore:` Repository maintenance
- `ci:` CI/CD configuration
- `perf:` Performance improvements
- `security:` Security improvements

## AI Contributor Attribution Policy
- Leave one blank line after the commit body before trailers.
- Append `Co-authored-by:` **only** when the corresponding AI agent genuinely contributed to the commit:
  - Claude: `Co-authored-by: Claude <noreply@anthropic.com>`
  - OpenAI Codex: `Co-authored-by: Codex <noreply@openai.com>`
- **Strict Accuracy Rule:** Never add a Claude or Codex trailer to commits created solely by humans or other assistants (such as Gemini/Antigravity). Never fabricate commits for contributor metrics.
- **Squash Merge Preservation:** When squash-merging a PR on GitHub, ensure all applicable `Co-authored-by:` trailers are preserved at the bottom of the squash commit message.
