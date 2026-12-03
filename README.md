> [!IMPORTANT]
> This repository is a read-only mirror of `packages/help-docs` in the private Acorny monorepo.
> Do not commit here: every sync from the monorepo overwrites this repository, so a direct commit is silently undone by the next sync.

# Acorny Help Center

Source for the public Acorny documentation site at <https://docs.acorny.io/>.

## Development

This package lives in the Acorny monorepo at `packages/help-docs`. Run commands from the monorepo root:

```bash
pnpm install
pnpm --filter @readwise/help-docs dev
pnpm --filter @readwise/help-docs lint
pnpm --filter @readwise/help-docs test
```

## Deployment

The source of truth is `packages/help-docs` in the monorepo. On every push to `main` that touches it, `.github/workflows/help-docs-mirror.yml` tests the site and syncs it to the public repository `acornyio/docs`. Vercel builds `docs.acorny.io` from that repository:

- Build command: `pnpm build`
- Output directory: `dist`

Do not commit to `acornyio/docs` directly: the next sync silently overwrites it with the monorepo version. See `docs/guides/HELP_DOCS_SITE.md` in the monorepo.

## License

No open-source license has been granted yet. All rights reserved unless a license is added to this repository.
