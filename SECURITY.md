# Security

## Reporting a vulnerability

**Please do not open a public issue.** Use GitHub's private reporting instead:

→ [Security → Report a vulnerability](https://github.com/schreibwerkstatt/homeassistant/security/advisories/new)

The report becomes a private advisory that only you and the maintainers see
until a fix is out. Not sure whether the problem is in the integration or in the
server? Report it here or in the
[main project](https://github.com/schreibwerkstatt/schreibwerkstatt/security/advisories/new) —
it will be passed on to where it belongs.

Helpful in a report:

- integration version (`manifest.json`), Home Assistant version, Schreibwerkstatt version
- what happens, and what should happen instead
- the shortest way to reproduce it, without real tokens or personal data

You will hear back within **14 days**. This is a spare-time project — there is
no round-the-clock on-call and no bug bounty. If you like, you will be credited
in the fix commit and the advisory.

## Supported versions

Only the latest release on `main` gets fixes. Updates reach you through the
Home Assistant Marketplace or HACS.

## In scope

The code in this repository. Of particular interest:

- **The API token.** It must only go to the configured Schreibwerkstatt URL in
  the `Authorization` header — never into logs, entity attributes or the frontend.
- **Per-user data.** With *Per-user values* enabled, the integration exposes
  writing time, characters, goals and cost per person. A way to get more than
  that (book titles, content) or to see it without that option is relevant.
- **The dashboard strategy** (`schreibwerkstatt-strategy.js`). It builds the
  dashboard from names that come from the server, such as users' display names;
  any way to inject markup or script through them is relevant.

## Out of scope

- **The Schreibwerkstatt server.** Separate repository:
  [schreibwerkstatt](https://github.com/schreibwerkstatt/schreibwerkstatt/blob/main/SECURITY.md).
- **Home Assistant itself**, including how it stores config entries on disk.
- **Turning off *Verify SSL certificate*** — that option exists for
  self-signed certificates and disables the check on purpose.
- **Dependencies** — please report them to their projects. If a flaw there is
  concretely exploitable *here*, it is very much worth a report.
