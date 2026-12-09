# Contributing

Read the blueprint and relevant phase before changing code. Create a focused feature or fix branch from the integration branch (or main for solo development). Use descriptive commits such as `feat(engine): validate workflow graph`. Keep pull requests small, include tests and document API changes. Do not commit secrets or generated build outputs. Run the implemented lint, typecheck, test and build scripts before requesting review. Do not mark a phase complete without its acceptance evidence. External provider tests require authorized test credentials.

## Commit Standards (Conventional Commits)

Use one of the standard prefixes for every commit:
- `feat:` New features
- `fix:` Bug fixes
- `docs:` Documentation changes
- `refactor:` Code restructuring
- `test:` Testing changes
- `chore:` Repository maintenance
- `ci:` CI/CD configuration
- `perf:` Performance improvements
- `security:` Security improvements

## Branch Protection & Pull Requests

- `main` is protected by repository rules requiring a Pull Request, linear history, resolved review threads, and **Squash and merge**.
- Never force-push or rewrite shared commit history.

## AI Contributor Attribution

When an AI coding assistant genuinely contributes to a commit, append the appropriate Git trailer after one blank line at the bottom of the commit message:
- **Claude:** `Co-authored-by: Claude <noreply@anthropic.com>`
- **OpenAI Codex:** `Co-authored-by: Codex <noreply@openai.com>`

Only attribute an agent that actually contributed to that commit—never add false co-author trailers, and never create empty/artificial commits. When squash-merging on GitHub, verify that any genuine `Co-authored-by:` trailers are preserved at the bottom of the squash commit message.
