# Changelog

## 0.7.0

- Breaking: follows the kernel's glossary code names (byte5ai/idaria#2978). `compat.core` is `>=2.4.0 <3.0`, so this version installs only on idaria kernel 2.4 or later in the 2.x line; a 1.x kernel refuses it. No source change.
- Build: `@idaria/plugin-api` comes from npm as the exact devDependency `2.4.0` (ADR 0405 in byte5ai/idaria); no kernel checkout is needed any more. The lower bound of `compat.core` equals that devDependency; the packaging script fails if the two differ.
- Rollout: publish to the idaria Hub only once the target hosts run idaria kernel 2.x.
- Changed: the `package.json` inside the ZIP no longer carries `devDependencies` or `scripts` (ADR 0405 §7).
- Docs: comments, README and script output use the words of the binding glossary (`docs/terminology.md` in byte5ai/idaria): administrator, kernel, secret, store, source, idaria Hub.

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
