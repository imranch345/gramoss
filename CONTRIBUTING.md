# Contributing to GramOSS

Thank you for helping build GramOSS!

## Development Workflow

1. Fork the repository under your account and create a feature branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. Install dependencies and start local infrastructure:
   ```bash
   cp .env.example .env
   docker compose up -d
   npm install
   npm run db:generate
   npm run db:push
   ```
3. Make sure your changes pass all checks before opening a PR:
   ```bash
   npm run typecheck
   npm run lint
   npm run test
   npm run build
   ```

## Coding Standards
- **TypeScript strict mode** is enabled across all workspaces. Avoid `any`.
- **Validation**: All API inputs must be validated with shared Zod schemas in `@gramoss/shared`.
- **Authorization & Privacy**: Every endpoint returning user content must respect `isPrivate`, `Block`, and `Mute` boundaries.
- **Security**: Never commit secrets, raw tokens, or unhashed credentials. Log sensitive account changes in `AuditLog`.
- **UI Parity**: Keep light and dark themes consistent using CSS variables (`--ig-*`) and responsive breakpoints (`<768px`, `768–1263px`, `>=1264px`).

## Commit Convention
Use Conventional Commits:
- `feat: add story reply notifications`
- `fix: enforce private account check on reels endpoint`
- `security: rotate refresh token on reuse detection`
- `docs: update local setup guide`
