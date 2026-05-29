# n8n-nodes-rocketcyber — Design Reference

## API Overview

| Item | Value |
|------|-------|
| Base URL | `https://api-<region>.rocketcyber.com/v3` |
| Regions | `api-us` (default), `api-eu`, `api-au` |
| Auth | `Authorization: Bearer <token>` — token from RocketCyber console → Provider Settings → API tab |
| Protocol | REST / JSON (read-only; all endpoints are GET) |
| API Version | v3 |

## Pagination

List endpoints return a standard envelope:

```json
{
  "totalCount": 250,
  "currentPage": 1,
  "totalPages": 3,
  "dataCount": 100,
  "data": [ … ]
}
```

Pagination query params: `page` (1-based) + `pageSize` (max 100).

The `rocketCyberApiRequestAllItems` transport helper collects all pages automatically. It stops when:
- `currentPage >= totalPages`, OR
- `data.length < pageSize` (short last page), OR
- `data` is empty.

Safety cap: 200 pages max (throws `NodeOperationError` to prevent runaway loops).

## Errors

RocketCyber error envelope:

```json
{ "name": "BadRequestError", "statusCode": 400, "message": "accountId is required", "details": { … } }
```

| Status | Meaning | Node message |
|--------|---------|--------------|
| 400 | Bad/missing params | `Bad request: <message>` |
| 401 | Bad token | `Authentication failed — check the RocketCyber API token and region.` |
| 403 | Forbidden | `Access forbidden.` |
| 404 | Not found | `Not found.` |
| 429 | Rate limited | `Rate limited — slow down requests and retry.` |
| other | Unexpected | `RocketCyber API error (<status>): <message>` |

## Credential Test

`GET /account` — returns the provider account object if auth is valid. Lightweight, no side-effects.

---

## Resource → Endpoint Map

All endpoints are **GET / read-only**.

### account — `/account`

Returns the top-level provider account object. No pagination (plain object).

| Param | Type | Notes |
|-------|------|-------|
| `accountId` | int | Filter to a specific customer sub-account |
| `details` | bool | Include extended detail |

### agents — `/agents`

List of installed RocketCyber agents (endpoints).

| Param | Type | Notes |
|-------|------|-------|
| `accountId` | int | Scope to a customer account |
| `status` | string | `online` / `offline` / `isolated` |
| `page` | int | Pagination page (1-based) |
| `pageSize` | int | Items per page (max 100) |
| `sort` | string | Sort field |

### incidents — `/incidents`

Security incidents (open, resolved, etc.).

| Param | Type | Notes |
|-------|------|-------|
| `accountId` | int | Scope to a customer account |
| `status` | string | `open` / `resolved` |
| `startDate` | string | ISO date range start |
| `endDate` | string | ISO date range end |
| `page` | int | |
| `pageSize` | int | |
| `sort` | string | |

### events — `/events`

Raw security events. **Requires `appId`.**

| Param | Type | Notes |
|-------|------|-------|
| `appId` | int | **Required.** App source identifier |
| `accountId` | int | Scope to a customer account |
| `verdict` | string | `informational` / `suspicious` / `malicious` |
| `details` | bool | Include extended detail |
| `startDate` | string | |
| `endDate` | string | |
| `page` | int | |
| `pageSize` | int | |
| `sort` | string | |

Event summary endpoint: `GET /events/summary` — same params, returns aggregate counts.

### firewalls — `/firewalls`

Firewall-detected threat events.

| Param | Type | Notes |
|-------|------|-------|
| `accountId` | int | Scope to a customer account |
| `page` | int | |
| `pageSize` | int | |

### office — `/office`

Microsoft 365 security events.

| Param | Type | Notes |
|-------|------|-------|
| `accountId` | int | Scope to a customer account |
| `page` | int | |
| `pageSize` | int | |

### apps — `/apps`

Installed/registered RocketCyber apps (integrations).

| Param | Type | Notes |
|-------|------|-------|
| `accountId` | int | Scope to a customer account |
| `status` | string | `active` / `inactive` |
| `page` | int | |
| `pageSize` | int | |

### defender — `/defender`

Microsoft Defender health/risk status. Single object (no pagination).

| Param | Type | Notes |
|-------|------|-------|
| `accountId` | int | Scope to a customer account |

Response shape: `{ health: "…", risk: "…" }`

---

## Implementation Notes

- All operations are read-only (GET only). No create/update/delete.
- `accountId` is the MSP customer account filter — omitting it returns provider-level data.
- `events` uniquely requires `appId`; the 400 error message from the API explicitly says "accountId is required" or "appId is required" depending on which is missing.
- The `rocketCyberApiRequestAllItems` helper handles pagination transparently; resource operation handlers decide whether to call the paginated helper (getAll) or single-page request (get).
- Icon: placeholder SVG (brand navy `#1B2A4A` + accent orange `#F2542D`, rocket glyph). All live icon sources (simpleicons, rocketcyber.com, api-us.rocketcyber.com, kaseya help) returned 404 or empty at time of scaffold. Replace with the real logo when available.
