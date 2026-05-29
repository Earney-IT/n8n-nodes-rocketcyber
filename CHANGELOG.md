# Changelog

All notable changes to `n8n-nodes-rocketcyber` will be documented here.

## 0.1.0 — 2026-05-29

Initial release.

### Added

- **RocketCyber node** (`usableAsTool: true`) — connects n8n to the RocketCyber (Kaseya managed SOC) v3 API (`https://api-<region>.rocketcyber.com/v3`). Read-only.
- **8 resources**: Account, Agent, Incident, Event, Firewall, Microsoft 365, App, Microsoft Defender.
- **Operations**: Get Many (with Return All / Limit) for list resources; Get for single-object resources (Account, Defender); Get Summary for Event.
- **Verified filters** (the API enforces a strict per-endpoint allowlist): Account ID on every resource; Status (`open`/`resolved`) on Incident; Status (`active`/`inactive`) on App; Verdict (`informational`/`suspicious`/`malicious`) on Event; required App on Event → Get Many, populated live from `/apps`.
- **Pagination engine** handling all three RocketCyber response shapes: page-based (`agents`/`incidents`/`events`/`firewalls`), whole-collection (`apps`/`office`), and single-object (`account`/`defender`/`events/summary`).
- **RocketCyber API credential** — region selector (US/EU/AU) + provider API token, with a live `GET /account` connection test.
- **Official RocketCyber rocket mark** as the node icon.
- **44 unit tests** across the registry, properties generator, transport, error mapping, and execution engine.
