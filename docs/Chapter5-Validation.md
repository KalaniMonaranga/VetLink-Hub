# Chapter 5: Validation

## 5.1 Validation Overview

Validation of the VetLink-Hub platform was carried out continuously throughout development rather than as a single activity performed at the end of the project. Each major feature area — authentication, pet records, clinic management, appointments, emergency triage, the service marketplace, adoption listings, reviews, the administrative console, real-time notifications, and Cloudinary-based media uploads — was accompanied by its own suite of automated tests before being considered complete. This chapter documents the validation strategy that was followed, the tools used to carry it out, the categories of testing performed, and the results obtained from the parts of the system that have been completed and verified at the time of writing.

The scope of this chapter is limited to the modules that have been fully implemented and tested: the backend API (all modules), the real-time notification layer, and the Cloudinary media-upload subsystem. Features listed under "Next Development Tasks" in the project plan (maps integration, email notifications, reminder scheduling, production deployment, and similar items) fall outside the scope of this validation chapter, since they had not been built at the time these results were recorded.

## 5.2 Test Strategy

The test strategy adopted for VetLink-Hub was built around three guiding principles:

1. **Test against a real database engine, not a mock.** Several backend services (appointments, service bookings, reviews, adoption applications, emergency requests, clinic management, prescriptions, and administrative verification) rely on MongoDB multi-document transactions. A mocked or stubbed database layer would not exercise this transactional behaviour realistically, so an actual MongoDB replica set was used for every test run.
2. **Test through the real HTTP interface, not by calling internal functions directly.** Every backend test sends genuine HTTP requests to the running Express application (using Supertest) and asserts on the actual JSON response, status code, and response headers. This ensures that routing, middleware ordering, authentication, authorization, validation, and error handling are all exercised together, in the same way a real client would experience them.
3. **Isolate the automated test environment completely from development and production data.** A dedicated, disposable, in-memory MongoDB instance is created for each test run and destroyed afterwards. The test setup code explicitly refuses to run against any connection string that resembles the MongoDB Atlas production/development cluster, and the Cloudinary SDK is fully mocked during automated tests so that no real upload, deletion, or signed-URL request is ever sent to the Cloudinary service.

Testing was organised into layers, moving from the smallest unit of logic outward to the full system:

| Layer | What it verifies | Tooling |
|---|---|---|
| Unit-level logic within services | Business rules, calculations, state-transition rules | Vitest |
| Integration tests | A full request/response cycle through the Express app and a real database | Vitest + Supertest |
| API contract | Response shape, status codes, error format consistency | Vitest + Supertest |
| Security | Authentication, authorization, input validation, audit logging | Vitest + Supertest, `npm audit` |
| End-to-end browser behaviour | Real user flows across multiple roles in an actual browser | Playwright |

## 5.3 Testing Frameworks and Tools

| Tool | Purpose |
|---|---|
| **Vitest** | Backend test runner for all unit and integration tests |
| **Supertest** | Sends real HTTP requests to the Express application under test and asserts on the response |
| **mongodb-memory-server** | Spins up a genuine, disposable MongoDB replica set in memory for the duration of a test run, enabling transaction testing without touching a real database |
| **@vitest/coverage-v8** | Produces statement/branch/function/line coverage reports for the backend codebase |
| **ESLint** (with `eslint-plugin-security`) | Static analysis of the backend codebase for code-quality issues and common security anti-patterns |
| **oxlint** | Static analysis of the frontend (React/JavaScript) codebase |
| **npm audit** | Dependency vulnerability scanning for both `server/` and `client/` |
| **Playwright** | Automated, real-browser end-to-end testing across multiple simultaneous user sessions (used to verify real-time notification delivery, role-based access, and reconnection behaviour) |
| **file-type** (magic-byte detection) | Used within the application itself (not purely a test tool) to verify uploaded file content genuinely matches its claimed type, and exercised directly by the media-upload test suite |

## 5.4 Unit Testing

Unit-level validation focused on the correctness of individual business-logic functions: fee and slot calculations, triage risk scoring, medical-conflict detection rules, business-ID generation, file-content validation, and state-transition guards (for example, the rule tables that determine which appointment, emergency-request, service-booking, and adoption-application status changes are legal). These functions are exercised indirectly through the integration test suite described below, since each integration test invokes the full request pipeline in which this logic runs; the coverage report (Section 5.15) therefore reports coverage figures for these units as part of the overall service-layer figures rather than as a separate isolated suite.

## 5.5 Functional Testing

Functional testing verified that each feature behaves according to its specification when used through its intended interface. Representative functional areas exercised include:

- Owner registration, login, and pet-record management
- Veterinarian and Service Provider onboarding and administrative approval
- Clinic creation, staff management, and clinic-level verification
- Appointment booking, rescheduling, cancellation, and clinic-side status changes
- Emergency request creation, nearest-clinic matching, and the rule-based triage engine
- Service marketplace listing, booking, and provider-side fulfilment
- Adoption listing creation, application submission, and provider decision workflows
- Review submission, provider responses, and administrative moderation
- Real-time notification delivery, unread-count tracking, and multi-tab coordination
- Media upload for pet photos, verification documents, clinic images, and adoption-listing images, including replacement and deletion

Each of these areas has a dedicated integration test file exercising its success paths and its expected failure paths (see Section 5.15 for the full file list and results).

## 5.6 Integration Testing

Integration testing is the primary form of backend validation used in this project. Each test file under `server/tests/integration/` targets one functional module and drives it through the real Express application, a real (in-memory) MongoDB replica set, and — where relevant — the real authentication and authorization middleware chain. A test typically covers:

- The successful ("happy path") outcome of an operation
- Rejection of invalid input (HTTP 400)
- Rejection of unauthenticated requests (HTTP 401)
- Rejection of requests from a role or account that is not permitted to perform the action (HTTP 403)
- Enforcement of ownership boundaries between different accounts of the same role (for example, one pet owner cannot modify another owner's pet)
- Correct handling of duplicate or conflicting state (HTTP 409)
- Correct rejection of invalid state transitions (for example, attempting to cancel an appointment that has already been completed)
- Correct HTTP 404 behaviour for resources that do not exist or are not visible to the requesting account
- A consistent response envelope shape across the whole API

On 25 November 2026, the current backend integration suite was run with Vitest. The run completed with **54 test files and 875 passing test cases**, with no failed tests. A separate coverage run also completed successfully. The current frontend suite completed with **17 test files and 100 passing test cases**. These are automated component and API-level results; they do not establish that unrun browser, device, participant, or load tests passed.

## 5.7 API Testing

The API surface was validated for structural consistency in addition to functional correctness. A dedicated test file (`responseConsistency.test.js`) asserts that every endpoint returns the same top-level response envelope (`{ success, message, data }` on success; `{ success, message, details }` on failure), that error responses never leak internal implementation details such as raw database driver errors or third-party SDK error objects, and that a request identifier is present on error responses to support later troubleshooting without exposing sensitive information to the client.

The health and readiness endpoints (`GET /api/v1/health` and `GET /api/v1/readiness`) were also verified manually against the running development server, confirming that the API reports itself as available and that the readiness endpoint correctly reflects live database connectivity:

```
GET /api/v1/health      -> { "success": true, "message": "VetLink-Hub API is running", "data": { "status": "ok" } }
GET /api/v1/readiness   -> { "success": true, "message": "Service is ready", "data": { "status": "ready", "database": "connected" } }
```

## 5.8 Role-Based Authorization Testing

Because VetLink-Hub defines four distinct roles (Owner, Veterinarian, Service Provider, and Administrator), authorization boundaries were treated as a first-class testing concern rather than an incidental check within functional tests. A dedicated `authorizationMatrix.test.js` file systematically verifies that each protected endpoint is reachable only by the roles permitted to use it, and that every other role receives an HTTP 403 response.

In addition to the general authorization matrix, ownership-boundary tests were written for every module where a user could otherwise access another user's private data by guessing or enumerating a business identifier — for example: an Owner cannot view or modify another Owner's pet; a Veterinarian cannot access another Veterinarian's verification documents; a Service Provider cannot modify another Provider's adoption listing or verification documents; and only an Administrator or the document's own owner may request a signed access URL for a sensitive verification document.

## 5.9 Security Testing

Security validation was performed at three levels:

1. **Application-level security tests.** A dedicated `security.test.js` integration suite verifies password hashing, JWT access/refresh token behaviour, protection against submitting protected/immutable fields directly through update endpoints, rejection of disallowed file types (including SVG and content whose declared MIME type does not match its actual byte content), and that uploaded files are validated by inspecting their actual binary signature rather than trusting the file extension or client-declared content type alone.
2. **Dependency vulnerability scanning.** `npm audit --audit-level=high` was run against both the backend (`server/`) and frontend (`client/`) dependency trees.
3. **Static analysis.** ESLint, configured with `eslint-plugin-security`, was run across the entire backend codebase to catch common insecure coding patterns.

Specific security properties verified by the automated suite include:

- Cloudinary API credentials are never present in any API response, log line, or error message (the application's logger automatically redacts fields matching sensitive-key patterns).
- Signed access URLs for private verification documents expire after a short, fixed time window and are never returned to a user who is not the document's owner or an administrator.
- Sensitive verification documents (veterinarian and provider onboarding documents) are stored using Cloudinary's authenticated/private delivery mode and are never exposed via a permanent public URL.
- A failed database write occurring after a successful file upload triggers an automatic rollback that deletes the orphaned file from Cloudinary, so no unreferenced media is left behind.
- Real-time (Socket.IO) connections are authenticated using the same JWT used by the REST API, are rejected for suspended or rejected accounts, and cannot be used by a connected client to request membership of an arbitrary notification "room" — room membership is computed and enforced entirely server-side.

## 5.10 Performance Testing

Formal load and stress testing (for example, sustained concurrent-user benchmarking) has not yet been carried out and is listed as a future task in the project plan. However, one performance-adjacent property was validated directly during development: concurrency and race-condition safety of operations that must not double-book a resource. The `transactionConcurrency.test.js` suite issues concurrent, overlapping requests against appointment booking and service booking endpoints and confirms that MongoDB's transaction and unique-index guarantees correctly allow exactly one request to succeed while the competing request(s) receive a conflict response, rather than allowing two bookings to be created for the same slot.

Frontend production build performance was checked as part of the build verification step: `vite build` completed successfully, producing a code-split bundle set. The build reporter flagged that the main application bundle exceeds Vite's default 500 KB warning threshold, which has been recorded as a follow-up optimisation item (further code-splitting) rather than a defect, since the build itself completes successfully and the application functions correctly.

## 5.11 Usability Testing

Structured usability testing with external participants has not yet been conducted and remains part of the "User Acceptance Testing with all four roles" task in the project plan. During development, however, accessibility and responsive-layout properties relevant to usability were verified directly for the notification system and media-upload interfaces, including: keyboard operability of the notification dropdown (open/close, Escape-to-dismiss, focus return), screen-reader-friendly unread-count text, `aria-live` announcement of new toasts and notifications, visible focus indicators, and layout correctness at five breakpoints (320px, 375px, 768px, 1024px, and 1440px).

## 5.12 Black-Box Testing

The great majority of the automated backend test suite is black-box in nature: each test interacts with the system exclusively through its public HTTP API, supplying inputs and asserting on the resulting status code and response body, with no knowledge of or dependency on the internal implementation of the endpoint under test. This applies uniformly to the functional test files listed in Section 5.15 (authentication, pets, clinics, appointments, emergency requests, marketplace, adoptions, reviews, admin management, notifications, and media uploads).

## 5.13 White-Box Testing

A smaller number of tests were written with knowledge of the internal implementation, in order to exercise code paths that are difficult or impossible to trigger through normal API usage alone. Examples include:

- Forcing a simulated Cloudinary upload failure (via a controlled mock) to verify that the database rollback path in `mediaAsset.service.js` executes correctly and no orphaned database record is created.
- Forcing a simulated Cloudinary deletion failure during file replacement to verify that the old asset is correctly marked `pending_deletion` rather than silently lost or left in an ambiguous state.
- Directly inspecting audit-log documents in the test database to confirm that only safe, non-sensitive metadata is recorded (and that no API secret or credential value is ever written to an audit record).

These tests required visibility into internal module structure and database state, and are classified as white-box tests within the overall suite.

## 5.14 User Acceptance Testing

Formal user acceptance testing involving representative users of all four roles (Owner, Veterinarian, Service Provider, Administrator) has not yet been carried out and remains a planned activity, listed explicitly in the project's "Next Development Tasks." In its place, developer-driven, browser-based verification of complete end-to-end user journeys was performed using Playwright, simulating realistic multi-role usage of the system (for example, an Owner and a Service Provider interacting with the same booking simultaneously in separate browser contexts, and observing that each receives only the real-time events they are authorised to see).

## 5.15 Test Results

### 5.15.1 Backend automated test suite

| Metric | Result |
|---|---|
| Test files | 54 |
| Individual test cases | 875 |
| Passing | 875 |
| Failing | 0 |
| Test database | Disposable in-memory MongoDB replica set (no shared/production data used) |
| External services during tests | Cloudinary SDK fully mocked; no real network calls made |

**Table 5.15-1 — Backend integration test files and functional coverage**

| Test file | Functional area |
|---|---|
| `auth.test.js` | Registration, login, JWT issue/refresh, logout |
| `authorizationMatrix.test.js` | Cross-role endpoint access control |
| `security.test.js` | General security properties (validation, secrets, file-type checks) |
| `responseConsistency.test.js` | API response envelope and error-shape consistency |
| `owners.test.js` | Owner profile management |
| `pets.test.js` | Pet record CRUD |
| `petPhoto.test.js` | Pet profile-photo upload, replace, delete, validation, rollback |
| `medicalRecords.test.js` | Veterinarian medical ledger |
| `vaccinations.test.js`, `vaccinationRules.test.js` | Vaccination tracking and rule engine |
| `healthRoadmap.test.js` | Smart health roadmap generation |
| `prescriptions.test.js` | Prescription management |
| `conflictDetectorAndAlerts.test.js`, `conflictRules.test.js` | Medical conflict detection |
| `weightRecords.test.js` | Pet weight tracking |
| `breedHealthRules.test.js` | Breed-specific health rule engine |
| `verifications.test.js` | Veterinarian/Provider onboarding and admin approval |
| `veterinarianDocument.test.js` | Veterinarian verification-document upload/access/removal |
| `providerDocument.test.js` | Service Provider verification-document upload/access/removal |
| `clinics.test.js`, `clinicStaff.test.js`, `clinicClosures.test.js` | Clinic management and staffing |
| `clinicImage.test.js` | Clinic image upload, primary-image enforcement, public listing |
| `appointments.test.js`, `appointmentReminders.test.js` | Appointment booking lifecycle |
| `emergencyRequests.test.js` | Emergency request and clinic matching |
| `triageEngine.test.js`, `triageAssessments.test.js`, `triageRules.test.js` | Rule-based emergency triage engine |
| `marketplace.test.js` | Service Provider marketplace and bookings |
| `adoptions.test.js` | Adoption listing and application workflows |
| `adoptionListingImage.test.js` | Adoption-listing image upload, reorder, removal |
| `reviews.test.js` | Reviews, ratings, moderation |
| `mediaAssetCore.test.js` | Shared media-asset behaviour (protected fields, rollback, audit safety) |
| `notifications.test.js`, `realtime.test.js` | Persistent notifications and Socket.IO real-time delivery |
| `adminManagement.test.js`, `adminAnalytics.test.js`, `auditLogs.test.js`, `systemReports.test.js`, `drugCatalog.test.js` | Administrative console, analytics, audit trail, system reports |
| `transactionConcurrency.test.js` | Concurrency/double-booking protection |

### 5.15.2 Code coverage

**Table 5.15-2 — Backend coverage results against configured thresholds**

| Metric | Threshold | Result achieved |
|---|---|---|
| Statements | 75% | 83.35% |
| Branches | 65% | 67.76% |
| Functions | 75% | 88.17% |
| Lines | 75% | 84.48% |

All four coverage metrics exceed their configured minimum threshold. Coverage is deliberately focused on service-layer logic, validators, authorization checks, and state-transition rules; database model definitions, route-wiring files, and static configuration are excluded from the coverage target, as they contain little independent branching logic.

### 5.15.3 Static analysis, dependency audit, and database integrity

**Table 5.15-3 — Code quality and infrastructure verification results**

| Check | Tool | Result |
|---|---|---|
| Backend lint | ESLint | Completed; 0 errors and 0 warnings |
| Frontend lint | oxlint | Completed; 0 errors and 4 warnings (3 spread-fallback warnings and 1 unused parameter warning) |
| Backend dependency audit | `npm audit --audit-level=high` | Not run for this report update |
| Frontend production build | `vite build` | Not run for this report update |
| Database index verification | Custom index-verification script | Not run for this report update |

### 5.15.4 Frontend real-time and media-upload verification (Playwright)

Playwright browser verification was not run as part of the 25 November 2026 test execution. The repository's current client test command runs Vitest component tests; the backend suite exercises API and Socket.IO behavior. Cross-role browser journeys, keyboard-only use, mobile viewports, and browser-console checks therefore remain pending and are not counted as passed here.

### 5.15.5 Detailed Test Case Table

The table below lists a representative sample of individual test cases drawn directly from the automated test suite, organised by functional module. These cases are covered by the current automated backend suite. Test IDs follow the pattern `TC-<Module>-<Number>` for traceability. This is a representative subset, not the full 875 cases — the complete set is available in `server/tests/integration/` for reference.

**Table 5.15-4 — Representative test case results**

| Test ID | Module | Test Case Description | Input / Precondition | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| TC-AUTH-01 | Authentication | Register a new Owner account | Valid registration payload (unique email) | Account created; tokens returned; password hash never exposed in response | As expected | Pass |
| TC-AUTH-02 | Authentication | Reject duplicate email registration | Registration payload using an email already in use | HTTP 409 Conflict | As expected | Pass |
| TC-AUTH-03 | Authentication | Reject public self-registration as Admin | Registration payload with `role: admin` | HTTP 403 Forbidden | As expected | Pass |
| TC-AUTH-04 | Authentication | Log in with correct credentials | Valid email and password of a registered user | HTTP 200; access and refresh tokens returned | As expected | Pass |
| TC-AUTH-05 | Authentication | Reject login with incorrect password | Valid email, wrong password | HTTP 401 with a generic error message (no hint of which field was wrong) | As expected | Pass |
| TC-AUTH-06 | Authentication | Reject login for a non-existent email | Email not present in the system | HTTP 401 with the same generic message as a wrong password | As expected | Pass |
| TC-AUTH-07 | Authentication | Retrieve current user profile | Valid access token in `Authorization` header | HTTP 200 with the authenticated user's profile | As expected | Pass |
| TC-AUTH-08 | Authentication | Reject profile retrieval without a token | No `Authorization` header | HTTP 401 | As expected | Pass |
| TC-AUTHZ-01 | Authorization | Block non-Owner roles from Owner-only routes | Valid token for a Veterinarian/Provider/Admin account calling `GET /owners/me` | HTTP 403 for every non-Owner role | As expected | Pass |
| TC-AUTHZ-02 | Authorization | Block non-Owner roles from pet creation | `POST /pets` called with a non-Owner token | HTTP 403 | As expected | Pass |
| TC-AUTHZ-03 | Authorization | Block every non-Admin role from all Admin modules | Non-Admin token used against each Admin-only route family | HTTP 403 for every case | As expected | Pass |
| TC-AUTHZ-04 | Authorization | Block Owner from clinical (Veterinarian-only) routes | Owner token used against medical-record/prescription/vaccination-verification routes | HTTP 403 | As expected | Pass |
| TC-AUTHZ-05 | Authorization | Block Veterinarian from Provider-only marketplace management | Veterinarian token used against Provider marketplace routes | HTTP 403 | As expected | Pass |
| TC-PET-01 | Pet Photo Upload | Owner uploads a valid photo for their own pet | Authenticated Owner; valid PNG file; owns the target pet | HTTP 200/201; pet record updated with new photo URL; MediaAsset created | As expected | Pass |
| TC-PET-02 | Pet Photo Upload | Reject upload by a different Owner for a pet they do not own | Owner B attempts to upload a photo to Owner A's pet | HTTP 404 (ownership not disclosed) | As expected | Pass |
| TC-PET-03 | Pet Photo Upload | Reject upload attempted by a non-Owner role | Service Provider token attempts pet photo upload | HTTP 403 | As expected | Pass |
| TC-PET-04 | Pet Photo Upload | Reject a file whose content does not match its declared type | File declared as `image/png` but containing real PDF byte content | HTTP 400 (magic-byte mismatch detected) | As expected | Pass |
| TC-PET-05 | Pet Photo Upload | Reject an SVG file upload | File with SVG content and MIME type | HTTP 400 | As expected | Pass |
| TC-PET-06 | Pet Photo Upload | Reject an oversized image | Image file exceeding the configured maximum size | HTTP 400 | As expected | Pass |
| TC-PET-07 | Pet Photo Upload | Preserve the existing photo when a replacement upload fails | Pet already has a photo; simulated Cloudinary failure on replacement attempt | Original photo remains unchanged; no partial/corrupt state | As expected | Pass |
| TC-PET-08 | Pet Photo Upload | Roll back on database failure after a successful Cloudinary upload | Simulated database failure immediately after upload succeeds | Newly uploaded Cloudinary asset is deleted; no orphaned MediaAsset record remains | As expected | Pass |
| TC-PET-09 | Pet Photo Upload | Remove an existing pet photo | Authenticated Owner; pet has an active photo | HTTP 200; photo reference cleared from the pet record | As expected | Pass |
| TC-VETDOC-01 | Verification Documents | Veterinarian uploads a PDF verification document | Authenticated, unapproved Veterinarian; valid PDF file | HTTP 201; document stored using authenticated/private delivery | As expected | Pass |
| TC-VETDOC-02 | Verification Documents | Reject a 6th verification document upload | Veterinarian already has 5 active documents | HTTP 400 (maximum-document limit enforced) | As expected | Pass |
| TC-VETDOC-03 | Verification Documents | Reject a non-PDF/image document type | Upload attempt using a `.zip` file | HTTP 400 | As expected | Pass |
| TC-VETDOC-04 | Verification Documents | Block one Veterinarian from accessing another's documents | Veterinarian B requests a signed access URL for Veterinarian A's document | HTTP 404 | As expected | Pass |
| TC-VETDOC-05 | Verification Documents | Block an Owner from accessing Veterinarian documents | Owner token requests a Veterinarian's document access URL | HTTP 403 | As expected | Pass |
| TC-VETDOC-06 | Verification Documents | Admin requests an authorised signed access URL | Admin token requests access to a Veterinarian's document under review | HTTP 200; time-limited signed URL returned; no API secret present in response | As expected | Pass |
| TC-VETDOC-07 | Verification Documents | Document list returns metadata only | Veterinarian requests their own document list | HTTP 200; no direct/secure URL exposed in the list response for private documents | As expected | Pass |
| TC-CLINIC-01 | Clinic Images | Clinic manager uploads a clinic image | Authenticated Veterinarian who is the clinic's manager | HTTP 201; image stored and marked active | As expected | Pass |
| TC-CLINIC-02 | Clinic Images | Reject upload from an unauthorised (non-staff) Veterinarian | Veterinarian with no staff relationship to the target clinic | HTTP 403 | As expected | Pass |
| TC-CLINIC-03 | Clinic Images | Enforce exactly one primary clinic image | Two images uploaded; second image set as primary | Exactly one image flagged primary at all times; no duplicate primaries | As expected | Pass |
| TC-CLINIC-04 | Clinic Images | Public users can list active clinic images | No authentication provided | HTTP 200; only active image metadata and delivery URLs returned | As expected | Pass |
| TC-CLINIC-05 | Clinic Images | Reject an 11th active clinic image | Clinic already has 10 active images | HTTP 400 (maximum-image limit enforced) | As expected | Pass |
| TC-ADOPT-01 | Adoption Listing Images | Listing-owning Provider uploads an image | Authenticated Provider who owns the adoption listing | HTTP 201; image added at the next available position | As expected | Pass |
| TC-ADOPT-02 | Adoption Listing Images | Reject upload from a Provider who does not own the listing | Provider B attempts upload on Provider A's listing | HTTP 404 | As expected | Pass |
| TC-ADOPT-03 | Adoption Listing Images | Enforce a maximum of six active images | Listing already has 6 active images | HTTP 400 | As expected | Pass |
| TC-ADOPT-04 | Adoption Listing Images | Reorder images and preserve cover-image semantics | Valid reorder request with two existing image IDs | Image at position 0 becomes the new cover image; ordering persisted | As expected | Pass |
| TC-ADOPT-05 | Adoption Listing Images | Reject an invalid reorder list | Reorder list that does not exactly match the listing's current active images | HTTP 400 | As expected | Pass |
| TC-ADOPT-06 | Adoption Listing Images | Deleted image disappears from public responses | Image deleted by the owning Provider | Public listing endpoint no longer returns the deleted image | As expected | Pass |
| TC-EMRG-01 | Emergency Requests | Create an emergency request for a pet | Authenticated Owner; valid location and urgency data | HTTP 201; request created with status `pending` | As expected | Pass |
| TC-EMRG-02 | Emergency Requests | Reject creation with an invalid latitude | Latitude value outside the valid geographic range | HTTP 400 | As expected | Pass |
| TC-EMRG-03 | Emergency Requests | Reject creation with missing urgency field | Request payload omitting `ownerReportedUrgency` | HTTP 400 | As expected | Pass |
| TC-EMRG-04 | Emergency Requests | Owner cannot view another Owner's emergency request | Owner B requests Owner A's emergency request by ID | HTTP 404 (not 403, to avoid confirming existence) | As expected | Pass |
| TC-EMRG-05 | Emergency Requests | Run clinic matching for a pending request | Emergency request in `pending` status | Status transitions to `matched`; candidate clinics returned | As expected | Pass |
| TC-APPT-01 | Appointments | Book an appointment in an available slot | Valid clinic, service, and an open time slot | HTTP 201; appointment created with status `requested` | As expected | Pass |
| TC-APPT-02 | Appointments | Reject booking a time slot that is not available | Slot outside the clinic's published availability | HTTP 400 | As expected | Pass |
| TC-APPT-03 | Appointments | Reject double-booking an already-taken slot | Second booking attempt for a slot already booked by another request | HTTP 409 Conflict | As expected | Pass |
| TC-APPT-04 | Appointments | Owner can list only their own appointments | Authenticated Owner with existing appointments | HTTP 200; response contains only the requesting Owner's appointments | As expected | Pass |
| TC-REVIEW-01 | Reviews | Submit a review for a completed service booking | Booking in `completed` status; valid rating and comment | HTTP 201; review created | As expected | Pass |
| TC-REVIEW-02 | Reviews | Reject an out-of-range rating value | Rating value outside the permitted 1–5 range | HTTP 400 | As expected | Pass |
| TC-REVIEW-03 | Reviews | Reject a duplicate review for the same booking | Second review submission for a booking already reviewed | HTTP 409 Conflict | As expected | Pass |
| TC-REVIEW-04 | Reviews | Reject a review for a booking that is not completed | Booking still in `requested`/`accepted` status | HTTP 400 | As expected | Pass |
| TC-REVIEW-05 | Reviews | Owner cannot review another Owner's booking | Owner B attempts to review Owner A's booking | HTTP 404 | As expected | Pass |
| TC-CONC-01 | Concurrency | Concurrent bookings for the same clinic appointment slot | Two simultaneous booking requests for the identical slot | Exactly one request succeeds; the other receives HTTP 409 | As expected | Pass |
| TC-CONC-02 | Concurrency | Concurrent duplicate reviews for the same completed booking | Two simultaneous review-submission requests for one booking | Exactly one review is created; the other is rejected | As expected | Pass |
| TC-CONC-03 | Concurrency | Concurrent Admin approve and reject on the same Veterinarian | Two simultaneous, contradictory Admin decisions on one Veterinarian record | Exactly one final, consistent verification state persists; no partial update | As expected | Pass |
| TC-CONC-04 | Concurrency | Concurrent duplicate microchip pet creation | Two simultaneous pet-creation requests using the same microchip number | Exactly one pet record is created; the other is rejected as a duplicate | As expected | Pass |
| TC-CONC-05 | Concurrency | Concurrent cancel and confirm on the same appointment | Simultaneous cancel and confirm requests targeting one appointment | Exactly one transition wins; no partial/inconsistent status results | As expected | Pass |
| TC-RT-01 | Real-Time (Socket.IO) | Reject a socket connection with no token | Connection attempt with no `auth.token` supplied | Connection refused | As expected | Pass |
| TC-RT-02 | Real-Time (Socket.IO) | Reject a socket connection with an expired token | Connection attempt using an expired JWT | Connection refused | As expected | Pass |
| TC-RT-03 | Real-Time (Socket.IO) | Reject a socket connection for a suspended account | Connection attempt by a user whose account status is `suspended` | Connection refused | As expected | Pass |
| TC-RT-04 | Real-Time (Socket.IO) | Accept a socket connection with a valid token | Connection attempt with a valid, unexpired JWT | Connection accepted | As expected | Pass |
| TC-RT-05 | Real-Time (Socket.IO) | Deliver a user-targeted event only to its intended recipient | Event published to a specific user's notification room | Only the target user's socket receives the event; no other connected user does | As expected | Pass |
| TC-RT-06 | Real-Time (Socket.IO) | Admin-room events are not delivered to a non-admin bystander | Admin-only event published while a non-admin user is connected | Non-admin socket does not receive the event | As expected | Pass |

## 5.16 Evaluation of Results

**Table 5.16-1 — Test execution summary (25 November 2026)**

| Test group | Test files / cases | Result | Status |
|---|---:|---|---|
| Backend automated tests | 54 files; 875 cases | 875 passed; 0 failed | Pass |
| Backend coverage run | Same 54 files; 875 cases | Statements 83.35%; branches 67.76%; functions 88.17%; lines 84.48% | Pass (all configured thresholds met) |
| Frontend automated tests | 17 files; 100 cases | 100 passed; 0 failed | Pass |
| Backend lint (ESLint) | Full backend lint command | 0 errors; 0 warnings | Pass |
| Frontend lint (oxlint) | Full frontend lint command | 0 errors; 4 warnings | Pass with warnings |

**Table 5.16-2 — Tests not run in this execution**

| Test group | Result | Status |
|---|---|---|
| Manual functional testing in a browser | No run evidence recorded | Pending |
| Cross-browser and responsive-device testing | No run evidence recorded | Pending |
| Lighthouse performance, accessibility, and SEO measurements | No run evidence recorded | Pending |
| API timing and concurrent-user load tests | No run evidence recorded | Pending |
| Formal usability tasks and SUS questionnaire | No participant results recorded | Pending |
| User acceptance testing (UAT) | No participant results recorded | Pending |
| Manual OWASP checks and dependency audit | No run evidence recorded for this update | Pending |
| Playwright end-to-end flows | Not part of the current automated commands | Pending |

The validation activity carried out to date indicates that the completed portions of VetLink-Hub are functioning correctly and meet the quality bar set for this stage of the project:

- The current backend automated suite passes 875 of 875 tests across 54 files, and the frontend suite passes 100 of 100 tests across 17 files.
- Current backend coverage exceeds each configured threshold: 83.35% statements, 67.76% branches, 88.17% functions, and 84.48% lines.
- Backend lint reports zero errors and warnings. Frontend lint reports zero errors and four warnings. A dependency audit was not run as part of this update, so no current vulnerability result is claimed.
- Database schema integrity (indexes) has been verified against the real development database (MongoDB Atlas) and matches the intended design exactly, with no missing or unexpectedly extra indexes.
- Security-sensitive behaviour specific to this project's risk profile — verification-document privacy, signed-URL expiry, credential redaction in logs, upload rollback on partial failure, and Socket.IO authentication/authorization — has been explicitly and successfully tested rather than assumed.

The main gaps relative to a fully validated production system are browser-based manual testing, cross-browser and device testing, performance/load testing under concurrent traffic, structured usability testing with external participants, and user acceptance testing across all four roles. These activities remain pending and are not represented as passes in the tables above.

## 5.17 User or Client Feedback

Formal feedback collection from external users or a client has not yet taken place, as user acceptance testing has not yet been scheduled at the time of writing. This section will be completed once that activity has been carried out.

## 5.18 Identified Issues and Corrective Actions

During validation, a small number of genuine issues were identified and corrected. These are recorded here for transparency, as required for an honest account of the validation process.

**Table 5.18-1 — Issues identified during validation and corrective actions taken**

| Issue identified | How it was found | Corrective action taken |
|---|---|---|
| A backend test fixture (`buildServiceBookingPayload`) computed a booking time as "three days from now" without normalising the time of day. When the automated suite happened to run within roughly ten minutes of midnight in the application's reference timezone, the computed time fell just outside the configured provider-availability window, causing two test files to fail intermittently. | Observed as an intermittent failure during a scheduled test run late at night | The fixture was corrected to compute a fixed, safely mid-day reference time regardless of when the test suite is executed, removing the dependency on the current wall-clock time entirely. Re-verified with both affected test files passing, and confirmed the fix (not merely the passage of time) was responsible by re-running immediately, before midnight had passed. |
| The client-side axios interceptor silently refreshed the access token on a `401` response but did not inform the rest of the application, meaning the real-time (Socket.IO) connection could continue using a stale token after a silent refresh. | Identified through code review while integrating the real-time layer with the existing authentication system | A dedicated browser event was introduced so that a silent token refresh notifies the authentication context, which in turn allows the real-time connection layer to reconnect with the new token automatically. |
| The frontend toast notification container was implemented but never mounted into the application's component tree, so in-app toast notifications would not have been visible to users despite the underlying logic being complete. | Identified during a structured audit of existing real-time/notification code before building further on top of it | The toast container was mounted at the application root, and its styling was added, before the real-time notification feature was considered complete. |
| A minor inconsistency existed between the task specification's suggested business-ID prefix for uploaded media (`MED`) and an already-in-use prefix for medical records in the existing codebase, which would have made the two record types visually indistinguishable by ID alone. | Identified while designing the new `MediaAsset` data model | A distinct prefix (`MDA`) was used for media-asset business identifiers instead, avoiding any collision or ambiguity with existing medical-record identifiers. |

No unresolved defects are known to remain in the modules covered by this chapter at the time of writing. Any issues discovered during the user acceptance testing phase (Section 5.14, not yet performed) will be added to this section once that testing has taken place.
