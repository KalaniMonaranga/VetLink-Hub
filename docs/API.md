# API Overview

This document describes the conventions shared across the entire
VetLink-Hub backend API. For the exhaustive per-endpoint reference
(parameters, request/response schemas, status codes), see
`docs/openapi.yaml`.

Base path: all routes are mounted under `/api/v1`.

## Authentication

Every route except `POST /api/v1/auth/register`, `POST
/api/v1/auth/login`, `POST /api/v1/auth/refresh`, `GET /api/v1/health`,
and `GET /api/v1/readiness` requires a bearer access token:

```
Authorization: Bearer <accessToken>
```

Access tokens are short-lived (15 minutes by default). When one expires,
exchange the refresh token for a new pair via `POST /api/v1/auth/refresh`
— refresh tokens rotate on every use, so store the newly-returned refresh
token and discard the old one. See `docs/SECURITY.md` for the full
authentication design.

## Roles

| Role | Value |
|---|---|
| Pet owner | `owner` |
| Veterinarian | `veterinarian` |
| Service provider (grooming, boarding, etc.) | `service_provider` |
| Platform administrator | `admin` |

Veterinarian and service-provider accounts start in a `pending`
verification state and cannot act on protected resources until an admin
approves them (`PATCH /api/v1/admin/verifications/veterinarians/:id/approve`
or `/providers/:id/approve`).

## Response envelope

Every successful response:

```json
{
  "success": true,
  "message": "Human-readable description",
  "data": { }
}
```

Every error response:

```json
{
  "success": false,
  "message": "Human-readable description",
  "details": null
}
```

`details` is `null` for most errors and an array of field-level messages
for validation failures (400s). Unexpected 5xx errors additionally include
a `stack` field, but **only** when `NODE_ENV !== 'production'` — this
never happens in production.

## Standard status codes

| Code | Meaning |
|---|---|
| 200 | Success (read or update) |
| 201 | Resource created |
| 400 | Validation failure / malformed request |
| 401 | Missing, invalid, or expired authentication |
| 403 | Authenticated but not permitted to perform this action |
| 404 | Resource not found (including cross-account access to a resource that exists but isn't yours — see `docs/SECURITY.md`) |
| 409 | Conflict — duplicate value on a unique field, or an invalid state transition |
| 413 | Request body exceeds the 1MB limit |
| 429 | Rate limit exceeded (`Retry-After` header included) |
| 500 | Unexpected server error |
| 503 | `/api/v1/readiness` only — database not connected |

## Pagination

List endpoints that support pagination accept `page` (1-indexed) and
`limit` query parameters and return:

```json
{
  "items": [ ],
  "pagination": {
    "page": 1,
    "limit": 25,
    "totalItems": 137,
    "totalPages": 6
  }
}
```

## Business IDs

Every domain entity has a human-readable business ID, distinct from its
internal MongoDB `_id`, in the form `PREFIX-000001` (a fixed 3-4 letter
prefix, a hyphen, and a zero-padded 6-digit sequence number). Business IDs
are what route parameters and cross-references use — internal `_id`
values are never exposed as route parameters.

| Entity | Prefix | Example |
|---|---|---|
| User | `USR` | `USR-000001` |
| Owner profile | `OWN` | `OWN-000001` |
| Veterinarian profile | `VET` | `VET-000001` |
| Provider profile | `PRO` | `PRO-000001` |
| Pet | `PET` | `PET-000001` |
| Clinic | `CLI` | `CLI-000001` |
| Clinic staff assignment | `CST` | `CST-000001` |
| Clinic closure | `CLS` | `CLS-000001` |
| Availability rule | `AVL` | `AVL-000001` |
| Medical record | `MED` | `MED-000001` |
| Medical record amendment | `AMD` | `AMD-000001` |
| Vaccination | `VAC` | `VAC-000001` |
| Vaccination rule | `VCR` | `VCR-000001` |
| Prescription | `RX` | `RX-000001` |
| Drug catalog entry | `DRG` | `DRG-000001` |
| Conflict alert | `CFA` | `CFA-000001` |
| Conflict rule | `CFR` | `CFR-000001` |
| Weight record | `WGT` | `WGT-000001` |
| Breed health rule | `BHR` | `BHR-000001` |
| Pet veterinarian-access grant | `PAG` | `PAG-000001` |
| Emergency request | `EMR` | `EMR-000001` |
| Appointment | `APT` | `APT-000001` |
| Service listing (marketplace) | `SRV` | `SRV-000001` |
| Service booking | `SBK` | `SBK-000001` |
| Adoption listing | `ADP` | `ADP-000001` |
| Adoption application | `ADA` | `ADA-000001` |
| Review | `REV` | `REV-000001` |
| Notification | `NOT` | `NOT-000001` |
| Audit log entry | `AUD` | `AUD-000001` |
| System report | `RPT` | `RPT-000001` |

## Module groups and mount points

| Module | Mount point(s) |
|---|---|
| Auth | `/api/v1/auth` |
| Owners | `/api/v1/owners` |
| Pets | `/api/v1/pets`, plus nested `/api/v1/pets/:petId/{veterinarian-access,vaccinations,weights,health-roadmap,prescriptions,conflict-alerts,emergency-requests,appointments,service-bookings}` |
| Veterinarians | `/api/v1/veterinarians` |
| Providers | `/api/v1/providers` |
| Admin verifications | `/api/v1/admin/verifications` |
| Medical records | `/api/v1/medical-records` |
| Vaccinations / vaccination rules | `/api/v1/vaccinations`, `/api/v1/admin/vaccination-rules` |
| Weight records | nested under pets only |
| Breed health rules | `/api/v1/admin/breed-health-rules` |
| Health roadmap | nested under pets only |
| Notifications | `/api/v1/notifications` |
| Prescriptions / conflict detection | `/api/v1/prescriptions`, `/api/v1/conflict-alerts`, `/api/v1/admin/drug-catalog`, `/api/v1/admin/conflict-rules` |
| Clinics | `/api/v1/clinics`, `/api/v1/admin/clinics`, plus nested `/api/v1/clinics/:clinicId/{emergency-requests,availability,availability-rules,closures,appointments}` |
| Emergency requests | `/api/v1/emergency-requests`, plus clinic/pet-nested variants |
| Clinic matching | `/api/v1/clinic-matching` |
| Appointments | `/api/v1/appointments`, plus clinic/pet-nested variants |
| Marketplace (service listings) | `/api/v1/provider/services`, `/api/v1/marketplace` |
| Service bookings | `/api/v1/provider/service-bookings`, `/api/v1/service-bookings`, plus pet-nested |
| Adoption listings | `/api/v1/provider/adoption-listings`, `/api/v1/adoptions` |
| Adoption applications | `/api/v1/provider/adoption-applications`, `/api/v1/adoption-applications`, `/api/v1/adoptions/:adoptionListingId/applications` |
| Reviews | `/api/v1/provider/reviews`, `/api/v1/reviews`, `/api/v1/admin/reviews`, `/api/v1/service-bookings/:serviceBookingId/review` |
| Audit logs | `/api/v1/admin/audit-logs` |
| Admin analytics | `/api/v1/admin/analytics` |
| System reports | `/api/v1/admin/reports` |
| Health / readiness | `/api/v1/health`, `/api/v1/readiness` (no auth required) |

Nested routes (e.g. `/api/v1/pets/:petId/vaccinations`) are mounted before
their general counterparts (`/api/v1/pets`) in `server/src/app.js`, since
Express matches path prefixes in registration order.

## Rate limiting

See `docs/SECURITY.md` and `docs/ENVIRONMENT.md` — every sensitive
endpoint category (login, registration, refresh, password operations,
report generation, emergency requests, marketplace booking, adoption
applications) has its own configurable limiter. General API traffic is
covered by a broader limiter applied to all of `/api`.
