# Database Indexes

This document catalogs every MongoDB index declared by VetLink-Hub's
Mongoose schemas (`server/src/modules/*/*.model.js`), the business reason
behind each one, and known gaps. It is meant to be read alongside
`scripts/verifyDatabaseIndexes.js`, which is the executable source of
truth for keeping a running database's actual indexes in sync with what
the schemas declare.

Conventions used below:

- **Collection** is the Mongoose-pluralized/lowercased collection name
  (e.g. model `User` -> collection `users`).
- "Auto (unique)" means the index comes from a `unique: true` path on the
  schema rather than an explicit `schema.index(...)` call.
- All indexes are ascending (`1`) unless noted otherwise; direction rarely
  matters for single-field indexes but is called out for compound/sort
  indexes where it does.

---

## User (`users`)

| Index | Type | Notes |
|---|---|---|
| `{ userId: 1 }` | unique (auto) | Business-facing ID (`USR-000001`), used in support/admin lookups. |
| `{ email: 1 }` | unique (auto) | Enforces one account per email; backs `User.findOne({ email })` in `auth.service.js` login/register — the hottest read path in the app. |

**Assessment:** solid. Login is the single most frequent query against
this collection and is fully covered by the unique email index.

---

## Owner (`owners`)

| Index | Type | Notes |
|---|---|---|
| `{ ownerId: 1 }` | unique (auto) | Business-facing ID lookups. |
| `{ user: 1 }` | unique (auto) | One owner profile per `User`; backs `Owner.findOne({ user: userId })`, used on nearly every owner-scoped request to resolve the profile from the authenticated user. |

**Assessment:** solid — the one hot query (`user` lookup) is covered by a
unique index, which also enforces the 1:1 relationship.

---

## Veterinarian (`veterinarians`)

| Index | Type | Notes |
|---|---|---|
| `{ veterinarianId: 1 }` | unique (auto) | Business-facing ID. |
| `{ user: 1 }` | unique (auto) | One vet profile per `User`; same role as `Owner.user`. |
| `{ doctorRegistrationNumber: 1 }` | unique, sparse (auto) | Registration numbers are unique when present; `sparse` allows many docs with the field unset (profile not yet completed) without unique-null collisions. |
| `{ nic: 1 }` | unique, sparse (auto) | National ID uniqueness, sparse for the same reason. |

**Assessment:** solid.

---

## Provider (`providers`)

| Index | Type | Notes |
|---|---|---|
| `{ providerId: 1 }` | unique (auto) | Business-facing ID. |
| `{ user: 1 }` | unique (auto) | One provider profile per `User`. |
| `{ registrationNumber: 1 }` | unique, sparse (auto) | Optional business registration number, unique when present. |

**Assessment:** solid.

---

## Clinic (`clinics`)

| Index | Type | Notes |
|---|---|---|
| `{ clinicId: 1 }` | unique (auto) | Business-facing ID. |
| `{ registrationNumber: 1 }` | unique (auto) | Enforces one clinic per registration number. |
| `{ location: '2dsphere' }` | geospatial | Powers `$nearSphere` proximity search in `clinic.service.js` and `clinicMatching.service.js` (owner-facing clinic search, emergency clinic matching). |
| `{ verificationStatus: 1 }` | single | Backs the admin "pending clinics" queue (`Clinic.find({ verificationStatus: PENDING })`). |
| `{ operationalStatus: 1 }` | single | Filters open/closed clinics in search. |
| `{ emergencyAvailable: 1 }` | single | Filters for emergency-capable clinics (used together with geo search filters). |
| `{ services: 1 }` | multikey | Filters clinic search by offered service. |
| `{ supportedSpecies: 1 }` | multikey | Filters clinic search by species treated. |
| `{ 'address.city': 1 }` | single | Text-free city filter in clinic search. |
| `{ 'address.district': 1 }` | single | District filter in clinic search. |

**Assessment:** solid and appropriately geospatial-heavy for the
platform's clinic-matching feature. The many single-field filter indexes
(`services`, `supportedSpecies`, city/district) support the clinic search
filter UI; because clinic search combines several of these filters with
the geospatial `$nearSphere` query, Mongo can only use one index per
query in most execution plans, so very filter-heavy searches may still
benefit from a compound index pairing `operationalStatus` /
`verificationStatus` with the filters most commonly combined — not
currently a problem at expected data volumes, but worth watching if
clinic search gets slow.

---

## ClinicStaff (`clinicstaffs`)

| Index | Type | Notes |
|---|---|---|
| `{ clinicStaffId: 1 }` | unique (auto) | Business-facing ID. |
| `{ clinic: 1, veterinarian: 1, status: 1 }` | compound | Backs membership checks like `ClinicStaff.findOne({ clinic, veterinarian, status: 'active' })` used throughout appointment/availability authorization. |
| `{ clinic: 1 }` | single | Backs the clinic staff roster listing (`ClinicStaff.find({ clinic })`). |

**Assessment:** solid; the compound index also satisfies the `{ clinic: 1 }`-only queries as a prefix, making the standalone `{ clinic: 1 }` index partially redundant, but it's cheap and harmless.

---

## AvailabilityRule (`availabilityrules`)

| Index | Type | Notes |
|---|---|---|
| `{ availabilityRuleId: 1 }` | unique (auto) | Business-facing ID. |
| `{ clinic: 1, veterinarian: 1, service: 1, dayOfWeek: 1 }` | compound | Backs slot-generation queries that resolve applicable rules for a clinic/vet/service/day combination. |
| `{ isActive: 1 }` | single | Filters out soft-disabled rules. |

**Assessment:** solid for the slot-generation hot path.

---

## ClinicClosure (`clinicclosures`)

| Index | Type | Notes |
|---|---|---|
| `{ closureId: 1 }` | unique (auto) | Business-facing ID. |
| `{ clinic: 1, startAt: 1, endAt: 1 }` | compound | Backs overlap checks (`ClinicClosure.findOne(overlapQuery)`) and the closures-by-clinic listing sorted by `startAt`. |
| `{ isActive: 1 }` | single | Filters active closures. |

**Assessment:** solid.

---

## Pet (`pets`)

| Index | Type | Notes |
|---|---|---|
| `{ petId: 1 }` | unique (auto) | Business-facing ID. |
| `{ microchipNumber: 1 }` | unique, sparse (auto) | Microchip numbers unique when present. |
| `{ passportCode: 1 }` | unique (auto) | Random UUID assigned on creation; used for pet "passport" sharing links. |
| `{ owner: 1, isActive: 1, createdAt: -1 }` | compound | Backs `Pet.find({ owner, isActive }).sort({ createdAt: -1 })` in `pet.service.js` — the owner pet-list/dashboard query, one of the most frequent owner-facing queries in the app. |

**Assessment:** solid. This compound index was added during this review —
`owner` previously had no index at all, unlike every other collection with
an `owner` reference (Appointment, Prescription, Vaccination,
WeightRecord, ConflictAlert, MedicalRecord, PetAccessGrant,
EmergencyRequest, ServiceBooking), each of which has at least `{ owner: 1 }`
covered directly or as a compound prefix. `Pet` was the outlier; it no
longer is.

---

## Appointment (`appointments`)

| Index | Type | Notes |
|---|---|---|
| `{ appointmentId: 1 }` | unique (auto) | Business-facing ID. |
| `{ owner: 1, scheduledStart: 1 }` | compound | Owner's appointment list/calendar. |
| `{ pet: 1, scheduledStart: 1 }` | compound | Pet's appointment history. |
| `{ clinic: 1, scheduledStart: 1 }` | compound | Clinic dashboard's appointments-by-date queries. |
| `{ veterinarian: 1, scheduledStart: 1 }` | compound | Vet's personal schedule. |
| `{ status: 1 }` | single | Status-filtered queries (e.g. requested/confirmed queues). |
| `{ scheduledStart: 1 }` | single | Used by reminder generation scanning a time window (`appointmentReminder.service.js`). |
| `{ bookingKey: 1 }` | unique, partial (`isSlotBlocking: true`) | Prevents double-booking the same clinic/vet/slot while still allowing many non-blocking documents (cancelled/rejected appointments) to share or omit a `bookingKey`. |

**Assessment:** solid — this is the most heavily-indexed and
correctly-modeled collection in the app; the partial unique index on
`bookingKey` is exactly the right tool for slot-collision prevention
without penalizing historical/cancelled rows.

---

## MedicalRecord (`medicalrecords`)

| Index | Type | Notes |
|---|---|---|
| `{ recordId: 1 }` | unique (auto) | Business-facing ID. |
| `{ pet: 1, visitDate: -1 }` | compound | Pet's medical history, newest first — the primary read pattern for a pet's chart. |
| `{ veterinarian: 1, createdAt: -1 }` | compound | Vet's authored-records list. |
| `{ status: 1 }` | single | Draft/signed filtering. |
| `{ owner: 1 }` | single | Owner-scoped record access checks. |

**Assessment:** solid.

---

## MedicalRecordAmendment (`medicalrecordamendments`)

| Index | Type | Notes |
|---|---|---|
| `{ amendmentId: 1 }` | unique (auto) | Business-facing ID. |
| `{ medicalRecord: 1, createdAt: -1 }` | compound | Backs `MedicalRecordAmendment.find({ medicalRecord }).sort({ createdAt... })` — the amendment history for a given record. |

**Assessment:** solid.

---

## Prescription (`prescriptions`)

| Index | Type | Notes |
|---|---|---|
| `{ prescriptionId: 1 }` | unique (auto) | Business-facing ID. |
| `{ pet: 1, prescribedDate: -1 }` | compound | Pet's prescription history, newest first. |
| `{ owner: 1 }` | single | Owner-scoped access. |
| `{ veterinarian: 1 }` | single | Vet's prescribed-list. |
| `{ status: 1 }` | single | Draft/active/cancelled filtering. |
| `{ startDate: 1 }` | single | Supports date-range scans (active-medication checks). |
| `{ endDate: 1 }` | single | Supports date-range scans (active-medication checks, conflict checking against currently-active prescriptions). |

**Assessment:** solid, arguably slightly over-indexed (five single-field
indexes plus a compound), but each maps to a real filter used by
conflict-checking or listing logic, and write volume on this collection
is low relative to read/append patterns, so the extra index-maintenance
cost is acceptable.

---

## ConflictAlert (`conflictalerts`)

| Index | Type | Notes |
|---|---|---|
| `{ conflictAlertId: 1 }` | unique (auto) | Business-facing ID. |
| `{ pet: 1, createdAt: -1 }` | compound | Pet's alert history, newest first. |
| `{ prescription: 1 }` | single | Alerts tied to a specific prescription. |
| `{ veterinarian: 1 }` | single | Vet's alert queue. |
| `{ severity: 1 }` | single | Severity filtering/sorting for triage. |
| `{ status: 1 }` | single | Open/acknowledged filtering. |
| `{ conflictRule: 1 }` | single | Rule-usage lookups (e.g. "which alerts came from this rule"). |

**Assessment:** solid.

---

## ConflictRule (`conflictrules`)

| Index | Type | Notes |
|---|---|---|
| `{ ruleId: 1 }` | unique (auto) | Business-facing ID. |
| `{ conflictType: 1 }` | single | Rule lookup by type during prescription conflict-checking. |
| `{ medicationCodes: 1 }` | multikey | Rule lookup by medication code during conflict-checking — likely the hottest query against this collection. |
| `{ severity: 1 }` | single | Severity filtering in rule administration. |
| `{ version: 1 }` | single | Version-aware rule resolution. |
| `{ isActive: 1 }` | single | Filters retired rules out of active conflict-checking. |

**Assessment:** solid; reference/rules data with low write volume, so the
index count is not a concern.

---

## BreedHealthRule (`breedhealthrules`)

| Index | Type | Notes |
|---|---|---|
| `{ ruleId: 1 }` | unique (auto) | Business-facing ID. |
| `{ species: 1, breed: 1, version: 1 }` | compound | Rule resolution for a given species/breed during health-roadmap generation. |
| `{ isActive: 1 }` | single | Filters retired rules. |

**Assessment:** solid.

---

## VaccinationRule (`vaccinationrules`)

| Index | Type | Notes |
|---|---|---|
| `{ ruleId: 1 }` | unique (auto) | Business-facing ID. |
| `{ species: 1, vaccineCode: 1, version: 1 }` | compound | Rule resolution during health-roadmap/vaccination-due generation. |
| `{ isActive: 1 }` | single | Filters retired rules. |
| `{ effectiveFrom: 1 }` | single | Effective-date range queries. |
| `{ effectiveTo: 1 }` | single | Effective-date range queries. |

**Assessment:** solid; reference data, low write volume.

---

## DrugCatalog (`drugcatalogs`)

| Index | Type | Notes |
|---|---|---|
| `{ drugId: 1 }` | unique (auto) | Business-facing ID. |
| `{ medicationName: 1 }` | single | Name-based lookup during prescribing/conflict-checking. |
| `{ genericName: 1 }` | single | Generic-name lookup. |
| `{ aliases: 1 }` | multikey | Alias-based lookup (brand names, alternate spellings). |
| `{ version: 1 }` | single | Version-aware resolution. |
| `{ isActive: 1 }` | single | Filters retired entries. |

**Assessment:** functional, but these are exact-match single-field
indexes on free-text-ish name fields. If drug lookup ever needs
substring/fuzzy/autocomplete search (a reasonable feature for a drug
catalog), a **text index** on `medicationName`/`genericName`/`aliases`
would be a better fit than relying on exact-match equality — currently
there are no text indexes anywhere in the schema, and this collection is
the most plausible candidate if that need arises. Not added here since
no current query requires it.

---

## Vaccination (`vaccinations`)

| Index | Type | Notes |
|---|---|---|
| `{ vaccinationId: 1 }` | unique (auto) | Business-facing ID. |
| `{ pet: 1, administeredDate: -1 }` | compound | Pet's vaccination history, newest first. |
| `{ pet: 1, vaccineCode: 1 }` | compound | Per-vaccine history for a pet (e.g. "has this pet had rabies, and when"). |
| `{ nextDueDate: 1 }` | single | Backs due/overdue vaccination scans (reminder generation). |
| `{ owner: 1 }` | single | Owner-scoped access. |
| `{ veterinarian: 1 }` | single | Vet's administered-vaccinations list. |

**Assessment:** solid.

---

## WeightRecord (`weightrecords`)

| Index | Type | Notes |
|---|---|---|
| `{ weightRecordId: 1 }` | unique (auto) | Business-facing ID. |
| `{ pet: 1, recordedAt: -1 }` | compound | Pet's weight history/growth chart, newest first. |
| `{ owner: 1 }` | single | Owner-scoped access. |

**Assessment:** solid.

---

## PetAccessGrant (`petaccessgrants`)

| Index | Type | Notes |
|---|---|---|
| `{ accessGrantId: 1 }` | unique (auto) | Business-facing ID. |
| `{ pet: 1, veterinarian: 1, status: 1 }` | compound | Backs active-grant checks (`PetAccessGrant.findOne({ pet, veterinarian, status: 'active', expiresAt: { $gt: now } })`) — the authorization check gating vet access to a pet's records. |
| `{ owner: 1 }` | single | Owner's grants-issued list. |
| `{ expiresAt: 1 }` | single | Supports expiry-scanning, but note this is a **plain** index, not TTL. |

**Assessment: missing TTL opportunity, not a correctness gap.** Expired
grants are checked with `expiresAt: { $gt: now }` in application logic
(`petAccessGrant.service.js`), so correctness doesn't depend on documents
being physically removed. However, expired grants currently accumulate
forever. Converting `{ expiresAt: 1 }` to a TTL index
(`expireAfterSeconds: 0`) would let MongoDB auto-purge expired grants —
worth considering, but changing index semantics (plain -> TTL) on a field
that's also used in inequality queries is a schema decision, not made
here.

---

## EmergencyRequest (`emergencyrequests`)

| Index | Type | Notes |
|---|---|---|
| `{ emergencyRequestId: 1 }` | unique (auto) | Business-facing ID. |
| `{ requestLocation: '2dsphere' }` | geospatial | Powers proximity-based clinic matching for emergency requests. |
| `{ owner: 1 }` | single | Owner's emergency-request history. |
| `{ status: 1 }` | single | Pending/active request queues. |
| `{ selectedClinic: 1 }` | single | Clinic-side incoming-emergency queries. |

**Assessment:** solid — correctly geospatial-indexed for the
emergency-matching algorithm in `clinicMatching.service.js`.

---

## ServiceListing (`servicelistings`)

| Index | Type | Notes |
|---|---|---|
| `{ serviceListingId: 1 }` | unique (auto) | Business-facing ID. |
| `{ provider: 1 }` | single | Provider's own listings management. |
| `{ category: 1 }` | single | Marketplace category filter. |
| `{ supportedSpecies: 1 }` | multikey | Species filter. |
| `{ status: 1 }` | single | Draft/published filter. |
| `{ 'price.amount': 1 }` | single | Price sort/range filter. |
| `{ 'address.city': 1 }` | single | City filter. |
| `{ 'address.district': 1 }` | single | District filter. |
| `{ location: '2dsphere' }` | geospatial | Proximity search (`$nearSphere` in `serviceListing.service.js`) — "services near me". |
| `{ createdAt: 1 }` | single | Newest-listings sort; note ascending direction means a "newest first" query (`sort({ createdAt: -1 })`) still uses this index (Mongo can scan either direction), just flagging that intent-wise a `-1` index would more directly match a "sort newest first" access pattern, though functionally equivalent for a single-field index. |

**Assessment:** solid, and correctly geospatial for marketplace proximity
search.

---

## AdoptionListing (`adoptionlistings`)

| Index | Type | Notes |
|---|---|---|
| `{ adoptionListingId: 1 }` | unique (auto) | Business-facing ID. |
| `{ provider: 1 }` | single | Provider's own listings management. |
| `{ species: 1 }` | single | Species filter in adoption browsing. |
| `{ status: 1 }` | single | Published/reserved/adopted filter. |
| `{ 'location.city': 1 }` | single | City filter. |
| `{ 'location.district': 1 }` | single | District filter. |
| `{ 'adoptionFee.amount': 1 }` | single | Fee sort/range filter. |
| `{ createdAt: 1 }` | single | Newest-listings sort (see note under ServiceListing re: direction). |

**Assessment:** solid. No geospatial index here (unlike Clinic/
ServiceListing/EmergencyRequest) — consistent with the model, since
`AdoptionListing` only stores `location.city`/`location.district` as
plain strings, not a GeoJSON point, so there is nothing to geo-index.

---

## AdoptionApplication (`adoptionapplications`)

| Index | Type | Notes |
|---|---|---|
| `{ adoptionApplicationId: 1 }` | unique (auto) | Business-facing ID. |
| `{ adoptionListing: 1 }` | single | Applications for a given listing. |
| `{ applicant: 1 }` | single | Applicant's own applications list. |
| `{ provider: 1 }` | single | Provider's incoming-applications queue. |
| `{ status: 1 }` | single | Submitted/approved/rejected filter. |

**Assessment:** solid.

---

## ServiceBooking (`servicebookings`)

| Index | Type | Notes |
|---|---|---|
| `{ serviceBookingId: 1 }` | unique (auto) | Business-facing ID. |
| `{ owner: 1, requestedStart: 1 }` | compound | Owner's bookings calendar. |
| `{ pet: 1, requestedStart: 1 }` | compound | Pet's booking history. |
| `{ provider: 1, requestedStart: 1 }` | compound | Provider's bookings calendar/dashboard. |
| `{ serviceListing: 1 }` | single | Bookings for a given listing. |
| `{ status: 1 }` | single | Status-filtered queues. |
| `{ bookingKey: 1 }` | unique, partial (`isSlotBlocking: true`) | Same double-booking-prevention pattern as `Appointment.bookingKey`. |

**Assessment:** solid — mirrors the well-designed `Appointment` indexing
strategy.

---

## Review (`reviews`)

| Index | Type | Notes |
|---|---|---|
| `{ reviewId: 1 }` | unique (auto) | Business-facing ID. |
| `{ serviceBooking: 1 }` | unique (auto) | Enforces exactly one review per completed booking; also backs `Review.findOne({ serviceBooking })` duplicate-review checks. |
| `{ provider: 1 }` | single | Provider's reviews list/rating aggregation. |
| `{ serviceListing: 1 }` | single | Listing's reviews list. |
| `{ status: 1 }` | single | Published/moderated filter. |

**Assessment:** solid.

---

## Notification (`notifications`)

| Index | Type | Notes |
|---|---|---|
| `{ notificationId: 1 }` | unique (auto) | Business-facing ID. |
| `{ recipient: 1, isRead: 1 }` | compound | Unread-count / unread-list queries — very hot path (bell icon badge). |
| `{ recipient: 1, scheduledFor: 1 }` | compound | Recipient's notification feed sorted by time; also covers `Notification.find({ recipient }).sort({ scheduledFor: -1 })` since Mongo can traverse a single-field-direction-agnostic compound index backwards. |
| `{ relatedPet: 1 }` | single | Pet-scoped notification lookups. |
| `{ type: 1 }` | single | Type-filtered admin/debugging queries. |

**Assessment: missing TTL opportunity, not a correctness gap.**
Notifications have no expiry field and no TTL index, so read notifications
accumulate indefinitely. This is a reasonable product choice (users may
want notification history), but if the collection is expected to grow
unbounded, a TTL index on `createdAt` (e.g. purge after 1 year) or an
archival job would bound its size. Not added here — no current
requirement calls for it, and adding a TTL index is a data-retention
policy decision, not a pure indexing fix.

---

## AuditLog (`auditlogs`)

| Index | Type | Notes |
|---|---|---|
| `{ auditLogId: 1 }` | unique (auto) | Business-facing ID. |
| `{ actor: 1, createdAt: -1 }` | compound | "What did this user do" admin queries, newest first. |
| `{ action: 1, createdAt: -1 }` | compound | "All occurrences of this action" queries, newest first. |
| `{ entityType: 1, entityId: 1 }` | compound | "History for this specific entity" queries. |
| `{ result: 1, createdAt: -1 }` | compound | Failure/success filtering for security review, newest first. |
| `{ createdAt: -1 }` | single | Plain newest-first admin log browsing. |
| `{ 'requestContext.requestId': 1 }` | single | Correlates a log entry back to a specific HTTP request (tracing/debugging). |

**Assessment:** solid and appropriately thorough for a compliance/audit
collection — this is the kind of collection where over-indexing for
"how might an admin need to slice this" is justified, since writes are
append-only and reads are investigative. **Missing TTL opportunity, not a
correctness gap:** audit logs have no TTL/retention index either; if
there's a compliance-driven retention period (e.g. "keep 2 years"), a TTL
index on `createdAt` would enforce it automatically, but this is a policy
decision outside the scope of this review.

---

## SystemReport (`systemreports`)

| Index | Type | Notes |
|---|---|---|
| `{ reportId: 1 }` | unique (auto) | Business-facing ID. |
| `{ reportType: 1 }` | single | Filter reports by type in the admin reports list. |
| `{ status: 1 }` | single | Filter generating/completed/failed reports. |
| `{ format: 1 }` | single | Filter by output format. |
| `{ createdAt: -1 }` | single | Newest-reports-first admin listing. |

**Assessment: missing TTL opportunity, not a correctness gap.**
`SystemReport` has an `expiresAt` field but, like `PetAccessGrant`, it is
not TTL-indexed — generated reports (which may include exported data)
accumulate forever unless purged by a separate job. If there is no
external cleanup job for this collection, a TTL index on `expiresAt`
would be the natural fit. Not added here for the same reason as above:
converting a field's index type is a schema/retention decision, not a
missing-index bug.

---

## Summary of genuinely missing indexes

The one genuine oversight this review found —
**`Pet.owner` had no index at all**, despite backing the core owner
pet-list/dashboard query — was fixed directly during this pass by adding
`petSchema.index({ owner: 1, isActive: 1, createdAt: -1 })` to
`server/src/modules/pets/pet.model.js`, since it was a small, additive,
clearly-justified change rather than a broader schema redesign. Everything
below remains a documentation note only, for a future deliberate decision:

1. Three collections (`PetAccessGrant.expiresAt`, `SystemReport.expiresAt`,
   and implicitly `Notification`/`AuditLog` via `createdAt`) have
   unbounded growth with no TTL index — a retention-policy decision, not
   a bug, but worth a deliberate call.
2. `DrugCatalog` name/alias fields use exact-match indexes only; a text
   index would be needed if fuzzy/autocomplete drug search becomes a
   requirement.

## How this document is kept honest

Run `npm run verify-db-indexes` (from either the repo root or `server/`)
to compare a live database's actual indexes against what every model's
schema declares, and to create any indexes the schema declares that are
missing from the database. See `scripts/verifyDatabaseIndexes.js`.
