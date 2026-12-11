# Changelog

## Unreleased

- Breaking (0.7.0): follows the kernel's glossary code names (byte5ai/idaria#2978). `compat.core` is `>=2.0.0 <3.0`, so this version installs only on idaria core 2.x; a 1.x kernel refuses it. Builds against `@idaria/plugin-api` 2.0.0 (exact devDependency). No source change.
- Build: `@idaria/plugin-api` comes from npm as the exact devDependency `1.120.0` (ADR 0405 in byte5ai/idaria); no core checkout is needed any more.
- The manifest's `compat.core` is now `>=1.120.0 <2.0`, equal to that devDependency; the packaging script fails if the two differ.
- Rollout: the next published version installs only on idaria v0.271.1 or later. idaria.byte5.net runs v0.267, so publish to the idaria Hub only after its next update.
- Changed: the `package.json` inside the ZIP no longer carries `devDependencies` or `scripts` (ADR 0405 §7).
- Docs: comments, README and script output use the words of the binding glossary (`docs/terminology.md` in byte5ai/idaria): administrator, kernel, secret, store, source, idaria Hub. Prose only; code names are unchanged.

## 0.6.0

<!-- rebrand-keep:start -->
### Product rename omadia -> idaria

- The plugin id is now `@idaria/integration-google-workspace` (was `@omadia/integration-google-workspace`). Hard cut, no alias for the old id. `service_types` `from`, the peer dependency and the bundler externals are `@idaria/plugin-api`.
- `scripts/publish.mjs` (`npm run publish:hub`) defaults to `https://hub.idaria.ai`; authors, homepage and repository point at idaria.
- The multipart boundary prefix of Gmail/Drive uploads is `idaria-gw-` (random per request, no stored state); the example service-account address in help texts is `idaria@...`.
<!-- rebrand-keep:end -->
- Unchanged: tools, services (`googleworkspace.client`, `googleworkspace.cache`), permissions, behaviour. The plugin persists nothing under its own name.

## 0.5.0

- Manifest: all 20 tools have a `capabilities:` entry with `side_effects` (spec 2042 plugin boundary): 11 `read`, 9 `write` (calendar create/update, gmail send/draft, sheet write/add_tab/duplicate_tab/batch_update, drive create).
- `compat.core` is now `>=1.78.0 <2.0`.
- Audit: no model access, no persona/AGENT.md; JWT signing uses `node:crypto` (no network), all HTTP goes through `ctx.http`. No code change.
