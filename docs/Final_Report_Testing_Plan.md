# VetLink-Hub — Final Report Testing Plan (Chapter 5: Validation)

This is a working guide for writing the Validation chapter of the final report.
It lists every page in the system, the six testing types to carry out, the
test cases for each, and the figures and tables to capture as evidence.
Figure and table numbers are suggestions. Renumber them to fit the final document.

---

## Part A — System Overview

**VetLink-Hub** is a MERN Progressive Web App for pet healthcare. It has
**5 portals**: Public/Guest, Pet Owner, Veterinarian, Service Provider and Administrator.

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router 7, React Hook Form + Zod, Leaflet maps, Socket.IO client, Lucide icons |
| Backend | Node.js, Express 5, Mongoose 9, JWT, bcrypt, Helmet, express-rate-limit, Multer, Socket.IO |
| Database | MongoDB (replica set, so multi-document transactions work) |
| External services | Cloudinary (media), Nominatim/OpenStreetMap (geocoding and maps), Nodemailer (email), Google Gemini (MyPetBot chatbot) |
| Existing tests | Backend: Vitest + Supertest + mongodb-memory-server (42 files, about 700 tests). Frontend: Vitest + Testing Library (16 files). Static analysis: ESLint (security plugin) and oxlint |

**Main features:** pet passport, weight history, vaccinations, health roadmap,
rule-based emergency triage (Low / Moderate / High / Critical), emergency clinic
matching and route map, nearby clinics and providers, appointment booking and
rescheduling, medical ledger with tamper-evident record hashes, prescriptions with
drug-conflict alerts, service marketplace and bookings, adoption listings and
applications, reviews, real-time notifications, email notifications, the MyPetBot
chatbot, admin analytics, audit logs, CSV reports, and light/dark theme.

---

## Part B — Complete Page Inventory (113 pages)

### B1. Public / Authentication pages (7)
| # | Page | Route |
|---|---|---|
| P1 | Login | `/login` |
| P2 | Register (Owner / Vet / Provider) | `/register` |
| P3 | Forgot Password | `/forgot-password` |
| P4 | Reset Password | `/reset-password` |
| P5 | Public Emergency Triage (guest) | `/emergency/triage` |
| P6 | Unauthorized (403) | `/unauthorized` |
| P7 | Not Found (404) | `*` |

### B2. Pet Owner portal (`/owner`, 37 pages)
| # | Page | Route |
|---|---|---|
| O1 | Owner Dashboard | `/owner` |
| O2 | Owner Profile | `/owner/profile` |
| O3 | My Pets (list) | `/owner/pets` |
| O4 | Add Pet | `/owner/pets/new` |
| O5 | Pet Passport | `/owner/pets/:petId` |
| O6 | Edit Pet | `/owner/pets/:petId/edit` |
| O7 | Pet Weight History | `/owner/pets/:petId/weights` |
| O8 | Pet Vaccinations | `/owner/pets/:petId/vaccinations` |
| O9 | Pet Health Roadmap | `/owner/pets/:petId/health-roadmap` |
| O10 | My Appointments | `/owner/appointments` |
| O11 | Book Appointment | `/owner/appointments/new` |
| O12 | Appointment Details | `/owner/appointments/:id` |
| O13 | Reschedule Appointment | `/owner/appointments/:id/reschedule` |
| O14 | Emergency Hub | `/owner/emergency` |
| O15 | Emergency Triage (request) | `/owner/emergency/triage` |
| O16 | Emergency Clinic Matches | `/owner/emergency/clinics/:id` |
| O17 | My Emergency Requests | `/owner/emergencies` |
| O18 | Emergency Request Details | `/owner/emergencies/:id` |
| O19 | Emergency Route Map | `/owner/emergencies/:id/route` |
| O20 | Nearby Clinics (map) | `/owner/clinics/nearby` |
| O21 | Clinic Profile | `/owner/clinics/:clinicId` |
| O22 | Nearby Providers (map) | `/owner/providers/nearby` |
| O23 | Provider Public Profile | `/owner/providers/:providerId` |
| O24 | Pet Triage Questionnaire | `/owner/pets/:petId/emergency-triage` |
| O25 | Triage History | `/owner/triage-history` |
| O26 | Triage Result | `/owner/triage/:id` |
| O27 | Service Marketplace | `/owner/marketplace` |
| O28 | Service Listing Details | `/owner/marketplace/services/:id` |
| O29 | Book a Service | `/owner/marketplace/services/:id/book` |
| O30 | My Service Bookings | `/owner/service-bookings` |
| O31 | Service Booking Details | `/owner/service-bookings/:id` |
| O32 | Adoption Marketplace | `/owner/adoptions` |
| O33 | Adoption Listing Details | `/owner/adoptions/:id` |
| O34 | Apply for Adoption | `/owner/adoptions/:id/apply` |
| O35 | My Adoption Applications | `/owner/adoption-applications` |
| O36 | Adoption Application Details | `/owner/adoption-applications/:id` |
| O37 | Notifications | `/owner/notifications` |
| — | MyPetBot Chatbot (floating widget) | all pages |
| — | Notification Bell / Dropdown | top bar |

### B3. Veterinarian portal (`/veterinarian`, 18 pages)
| # | Page | Route |
|---|---|---|
| V1 | Veterinarian Dashboard | `/veterinarian` |
| V2 | Veterinarian Profile and Verification Status | `/veterinarian/profile` |
| V3 | Register Clinic | `/veterinarian/clinics/new` |
| V4 | Edit Clinic | `/veterinarian/clinics/:id/edit` |
| V5 | My Patients | `/veterinarian/patients` |
| V6 | Patient Medical Ledger | `/veterinarian/patients/:petId` |
| V7 | Patient Appointments | `/veterinarian/patients/:petId/appointments` |
| V8 | Create Medical Record | `/veterinarian/patients/:petId/medical-records/new` |
| V9 | Medical Record Details | `/veterinarian/medical-records/:id` |
| V10 | Edit (Amend) Medical Record | `/veterinarian/medical-records/:id/edit` |
| V11 | Pet Prescriptions | `/veterinarian/patients/:petId/prescriptions` |
| V12 | Create Prescription (with conflict alerts) | `/veterinarian/patients/:petId/prescriptions/new` |
| V13 | Prescription Details | `/veterinarian/prescriptions/:id` |
| V14 | Edit Prescription | `/veterinarian/prescriptions/:id/edit` |
| V15 | Pet Vaccinations (vet view) | `/veterinarian/patients/:petId/vaccinations` |
| V16 | Add Vaccination | `/veterinarian/patients/:petId/vaccinations/new` |
| V17 | Edit Vaccination | `/veterinarian/vaccinations/:id/edit` |
| V18 | Notifications | `/veterinarian/notifications` |

### B4. Service Provider portal (`/provider`, 18 pages)
| # | Page | Route |
|---|---|---|
| S1 | Provider Dashboard | `/provider` |
| S2 | Provider Profile and Verification | `/provider/profile` |
| S3 | Provider Location (with privacy setting) | `/provider/location` |
| S4 | My Service Listings | `/provider/services` |
| S5 | Create Service Listing | `/provider/services/new` |
| S6 | Service Listing Details | `/provider/services/:id` |
| S7 | Edit Service Listing | `/provider/services/:id/edit` |
| S8 | Availability Schedule | `/provider/availability` |
| S9 | Service Bookings | `/provider/bookings` |
| S10 | Booking Details (accept / start / complete) | `/provider/bookings/:id` |
| S11 | Adoption Listings | `/provider/adoptions` |
| S12 | Create Adoption Listing | `/provider/adoptions/new` |
| S13 | Adoption Listing Details | `/provider/adoptions/:id` |
| S14 | Edit Adoption Listing | `/provider/adoptions/:id/edit` |
| S15 | Adoption Applications | `/provider/adoption-applications` |
| S16 | Application Details (approve / reject) | `/provider/adoption-applications/:id` |
| S17 | Reviews (respond) | `/provider/reviews` |
| S18 | Notifications | `/provider/notifications` |

### B5. Administrator portal (`/admin`, 33 pages)
| # | Page | Route |
|---|---|---|
| A1 | Admin Dashboard | `/admin` |
| A2 | Triage Rules List | `/admin/triage-rules` |
| A3 | Create / Edit Triage Rule | `/admin/triage-rules/new`, `/:id/edit` |
| A4 | Triage Rule Details | `/admin/triage-rules/:id` |
| A5 | Triage Rule Version History | `/admin/triage-rules/:id/versions` |
| A6 | Verifications Queue | `/admin/verifications` |
| A7 | Veterinarian Verification Review | `/admin/verifications/veterinarians/:id` |
| A8 | Provider Verification Review | `/admin/verifications/providers/:id` |
| A9 | User Management | `/admin/users` |
| A10 | User Details (suspend / activate) | `/admin/users/:id` |
| A11 | Clinics (pending / all) | `/admin/clinics`, `/admin/clinics/all` |
| A12 | Clinic Details | `/admin/clinics/:id` |
| A13 | Appointments Monitor | `/admin/appointments` |
| A14 | Appointment Details | `/admin/appointments/:id` |
| A15 | Emergencies Monitor | `/admin/emergencies` |
| A16 | Emergency Details | `/admin/emergencies/:id` |
| A17 | Service Listings Moderation | `/admin/marketplace/services` |
| A18 | Service Listing Details | `/admin/marketplace/services/:id` |
| A19 | Service Bookings Monitor | `/admin/marketplace/bookings` |
| A20 | Service Booking Details | `/admin/marketplace/bookings/:id` |
| A21 | Adoption Listings Moderation | `/admin/adoptions/listings` |
| A22 | Adoption Listing Details | `/admin/adoptions/listings/:id` |
| A23 | Adoption Applications Monitor | `/admin/adoptions/applications` |
| A24 | Adoption Application Details | `/admin/adoptions/applications/:id` |
| A25 | Reviews Moderation | `/admin/reviews` |
| A26 | Review Details (hide / restore) | `/admin/reviews/:id` |
| A27 | Analytics (charts) | `/admin/analytics` |
| A28 | Audit Logs | `/admin/audit-logs` |
| A29 | Audit Log Details | `/admin/audit-logs/:id` |
| A30 | Reports List | `/admin/reports` |
| A31 | Generate Report (CSV) | `/admin/reports/new` |
| A32 | Report Details / Download | `/admin/reports/:id` |
| A33 | Notifications | `/admin/notifications` |

---

## Part C — Suggested Chapter 5 Structure (Final Report)

```
5. Validation
 5.1  Validation Overview
 5.2  Test Strategy and Test Environment
      5.2.1 Test Environment (hardware, OS, browsers, devices, test accounts)
      5.2.2 Testing Tools
 5.3  Functional Testing (Core Features)
 5.4  Usability and UI Testing
 5.5  Compatibility and Responsiveness Testing
 5.6  Integration Testing
 5.7  Security Testing (Basic Checks)
 5.8  Performance Testing
 5.9  Automated Test Results (backend suite, coverage, frontend tests, lint, npm audit)
 5.10 User Acceptance Testing and Feedback
 5.11 Summary of Test Results
 5.12 Identified Issues and Corrective Actions
 5.13 Evaluation and Limitations of Testing
```

**Standard test-case table format** (use it for every testing type):

| Test ID | Test Case / Scenario | Page(s) | Test Steps | Test Data | Expected Result | Actual Result | Status (Pass/Fail) |
|---|---|---|---|---|---|---|---|

---

## Part D — Testing Types, Test Cases and Evidence

### 5.2 Test Environment (prepare first)
- **Test accounts:** one per role (Owner, Veterinarian, Provider, Admin). Use `scripts/seedTestAccounts.js`, `seedDemoClinics.js`, `seedDemoProviders.js`, `seedTriageRules.js`, `seedHealthRules.js` and `seedConflictRules.js` for demo data.
- **Browsers:** Chrome, Firefox, Edge, Safari (iPhone), Chrome (Android).
- **Devices / viewports:** 360×640 (small Android), 390×844 (iPhone 12–14), 768×1024 (iPad), 1366×768 (laptop), 1920×1080 (desktop).
- **Table 5.1:** Test environment specification.
- **Table 5.2:** Testing tools and their purpose.

---

### 5.3 Functional Testing (Core Features)
**Method:** manual black-box tests through the UI, supported by the automated backend integration suite.

| ID | Module | Test Case | Pages |
|---|---|---|---|
| FT-01 | Auth | Register a new owner with valid data | P2 |
| FT-02 | Auth | Register with an existing email shows an error | P2 |
| FT-03 | Auth | Login with valid credentials redirects to the correct role dashboard | P1, O1/V1/S1/A1 |
| FT-04 | Auth | Login with a wrong password shows an error | P1 |
| FT-05 | Auth | Forgot password sends a reset email; reset with token works | P3, P4 |
| FT-06 | Auth | Logout clears the session and protected pages redirect to login | Topbar |
| FT-07 | Pets | Add a pet with photo upload | O4, O3 |
| FT-08 | Pets | Edit pet details; Pet Passport shows the update | O6, O5 |
| FT-09 | Pets | Add weight entry; history list updates | O7 |
| FT-10 | Pets | View vaccinations with due / overdue status | O8 |
| FT-11 | Pets | Health roadmap is generated from breed and vaccination rules | O9 |
| FT-12 | Triage | Guest completes public triage and gets risk level and first-aid guidance | P5 |
| FT-13 | Triage | Owner triage for a pet with critical symptoms gives **Critical** risk | O24, O26 |
| FT-14 | Triage | Owner triage with mild symptoms gives **Low** risk | O24, O26 |
| FT-15 | Triage | Triage history lists past assessments | O25 |
| FT-16 | Emergency | Submit an emergency request; matched clinics are ranked by score | O15, O16 |
| FT-17 | Emergency | Emergency route map shows the route and distance to the clinic | O19 |
| FT-18 | Maps | Nearby clinics found by current location and address search | O20 |
| FT-19 | Maps | Nearby providers shown; provider privacy hides the exact location | O22, S3 |
| FT-20 | Appointments | Book appointment: choose pet, clinic, service, then available slot | O11 |
| FT-21 | Appointments | Booking the same slot twice is blocked | O11 |
| FT-22 | Appointments | Reschedule and cancel an appointment | O12, O13 |
| FT-23 | Vet | Vet registers clinic; status stays pending until admin approves | V3, A12 |
| FT-24 | Vet | Create medical record; record appears on the ledger timeline | V8, V6 |
| FT-25 | Vet | Amend a medical record; amendment history is kept (tamper evidence) | V10, V9 |
| FT-26 | Vet | Create prescription that conflicts with an existing drug or allergy; conflict alert is shown | V12 |
| FT-27 | Vet | Add vaccination record; owner can see it | V16, O8 |
| FT-28 | Provider | Create service listing (draft, then published) | S5, S4 |
| FT-29 | Provider | Set availability schedule | S8 |
| FT-30 | Marketplace | Owner books a service; provider accepts, starts and completes it | O29, S10, O31 |
| FT-31 | Adoption | Provider creates adoption listing with images | S12 |
| FT-32 | Adoption | Owner applies; provider approves or rejects; owner sees the status | O34, S16, O36 |
| FT-33 | Reviews | Owner reviews a completed booking; provider responds | O31, S17 |
| FT-34 | Admin | Approve / reject vet and provider verification documents | A7, A8 |
| FT-35 | Admin | Suspend user; suspended user cannot log in | A10, P1 |
| FT-36 | Admin | Create / edit triage rule; a new version appears in history | A3, A5 |
| FT-37 | Admin | Hide a review; it disappears from the public view | A26 |
| FT-38 | Admin | Analytics charts load for a date range | A27 |
| FT-39 | Admin | Generate and download a CSV report | A31, A32 |
| FT-40 | Admin | Audit log records admin actions | A28, A29 |
| FT-41 | Chatbot | MyPetBot answers a question about how to book an appointment | Widget |
| FT-42 | Notifications | Mark one / all notifications as read; unread badge updates | O37 / Bell |

**Figures to capture**
- Figure 5.1 — Registration page with validation errors
- Figure 5.2 — Role-based dashboard after login (Owner)
- Figure 5.3 — Pet Passport page
- Figure 5.4 — Public triage result (Critical risk banner and first-aid guidance)
- Figure 5.5 — Emergency clinic matches with match scores
- Figure 5.6 — Emergency route map
- Figure 5.7 — Appointment booking with available slots
- Figure 5.8 — Prescription conflict alert panel
- Figure 5.9 — Medical record amendment history
- Figure 5.10 — Service booking timeline (requested to completed)
- Figure 5.11 — Admin verification approval screen
- Figure 5.12 — Admin analytics charts
- Figure 5.13 — MyPetBot chatbot conversation
- **Table 5.3** — Functional test cases and results (FT-01 to FT-42)

---

### 5.4 Usability and UI Testing
**Methods:**
1. **Task-based testing** with 5–10 participants (pet owners, vet students or staff). Record task success, time taken and number of errors.
2. **System Usability Scale (SUS)** questionnaire, 10 items. A score above 68 is above average.
3. **Nielsen's 10 heuristics** check by the developer and one peer.
4. **Accessibility check** with Lighthouse Accessibility and WAVE: contrast, aria labels, keyboard navigation, focus states.

| ID | Task given to the participant | Pages |
|---|---|---|
| UT-01 | Register and add your first pet | P2, O4 |
| UT-02 | Find the next vaccination due for your pet | O5, O8 |
| UT-03 | Your dog ate chocolate: use triage and find the nearest emergency clinic | O24, O16, O19 |
| UT-04 | Book a vet appointment for next week | O11 |
| UT-05 | Book a grooming service from the marketplace | O27, O29 |
| UT-06 | Apply to adopt a pet | O32, O34 |
| UT-07 | (Vet) Add a medical record and a prescription | V8, V12 |
| UT-08 | (Admin) Approve a pending veterinarian | A6, A7 |

| ID | UI check | Expected |
|---|---|---|
| UI-01 | Consistent sidebar / topbar across portals | Same layout and navigation pattern |
| UI-02 | Form validation messages (Zod) | Inline, clear and specific |
| UI-03 | Loading, empty and error states | Skeleton, EmptyState and ErrorMessage components shown |
| UI-04 | Toast messages on success or failure | Toast appears and auto-dismisses |
| UI-05 | Status badges (appointment, booking, triage risk colours) | Colour plus text label, not colour alone |
| UI-06 | Light / dark theme toggle | All pages readable in both themes |
| UI-07 | Confirmation dialog before destructive actions | ConfirmDialog shown before cancel or delete |
| UI-08 | Triage disclaimer visible | Disclaimer shown on every triage result |
| UI-09 | Keyboard-only navigation of login and booking forms | All inputs reachable, focus visible |
| UI-10 | Connection-lost banner when offline | ConnectionStatusBanner appears |

**Figures to capture**
- Figure 5.14 — Light theme and dark theme side by side
- Figure 5.15 — Form validation messages
- Figure 5.16 — Empty state and loading skeleton
- Figure 5.17 — SUS score chart (per participant and average)
- Figure 5.18 — Task completion time / success-rate chart
- Figure 5.19 — Lighthouse Accessibility score
- **Table 5.4** — Usability tasks and results (success %, average time, errors)
- **Table 5.5** — SUS questionnaire results
- **Table 5.6** — Heuristic evaluation findings
- **Table 5.7** — UI checks and results

---

### 5.5 Compatibility and Responsiveness Testing
**Method:** manual tests on real devices and browsers, plus Chrome DevTools Device Mode. The CSS breakpoints in the project are **480px, 768px and 900px**. Test on both sides of each.

**Browser compatibility matrix (Table 5.8)**
| Feature | Chrome | Firefox | Edge | Safari (iOS) | Chrome (Android) |
|---|---|---|---|---|---|
| Login / Register | | | | | |
| Dashboards (all roles) | | | | | |
| Leaflet maps and geolocation | | | | | |
| Photo / document upload | | | | | |
| Real-time notifications (WebSocket) | | | | | |
| Browser push notifications | | | | | |
| Theme toggle | | | | | |
| Chatbot widget | | | | | |

**Responsiveness matrix (Table 5.9)**
| Page | 360px | 390px | 768px | 1366px | 1920px |
|---|---|---|---|---|---|
| Login (P1) | | | | | |
| Owner Dashboard (O1) | | | | | |
| Pet Passport (O5) | | | | | |
| Public Triage (P5) | | | | | |
| Nearby Clinics map (O20) | | | | | |
| Emergency Route (O19) | | | | | |
| Book Appointment (O11) | | | | | |
| Marketplace (O27) | | | | | |
| Vet Medical Ledger (V6) | | | | | |
| Provider Dashboard (S1) | | | | | |
| Admin Dashboard and tables (A1, A9) | | | | | |
| Admin Analytics (A27) | | | | | |

| ID | Check | Expected |
|---|---|---|
| CR-01 | Sidebar becomes MobileNavigation below 900px | Mobile menu works |
| CR-02 | Admin data tables on mobile | Horizontal scroll, no layout break |
| CR-03 | Map resizes and stays usable on touch | Pinch zoom and markers work |
| CR-04 | Forms on mobile | Inputs full width, correct keyboard type (email, number) |
| CR-05 | Chatbot widget on 480px | Panel fits the screen |
| CR-06 | Landscape orientation on phone | No overflow |
| CR-07 | Browser zoom to 200% | Content still usable |

**Figures to capture**
- Figure 5.20 — Owner Dashboard on mobile, tablet and desktop (three-up)
- Figure 5.21 — Mobile navigation menu open
- Figure 5.22 — Nearby Clinics map on a mobile device
- Figure 5.23 — Admin table on mobile
- Figure 5.24 — Same page in Chrome, Firefox and Safari

---

### 5.6 Integration Testing
**Method:** the existing backend integration suite (Vitest + Supertest + real MongoDB replica set), plus manual end-to-end tests across roles in two browsers at once.

| ID | Integration point | Test | Expected |
|---|---|---|---|
| IT-01 | React ↔ Express REST API | Every page loads data through Axios | 200 response, data rendered |
| IT-02 | JWT access + refresh token | Access token expires, then auto-refresh | User stays logged in |
| IT-03 | Express ↔ MongoDB transactions | Two owners book the same slot at the same time | Only one succeeds (409 for the other) |
| IT-04 | Socket.IO real-time | Owner books service, provider gets notification instantly (two browsers) | Notification within about 1s, no refresh |
| IT-05 | Socket.IO real-time | Admin approves vet, vet dashboard updates live | Verification status changes live |
| IT-06 | Socket.IO reconnection | Stop network, then restore it | Banner shows, then reconnects |
| IT-07 | Cloudinary | Upload pet photo, replace it, delete it | Image URL stored, old asset removed |
| IT-08 | Nominatim geocoding | Address search returns coordinates | Map centres on the result |
| IT-09 | Leaflet / OpenStreetMap | Clinic markers and route render | Markers and polyline shown |
| IT-10 | Nodemailer email | Appointment created, status change, password reset | Email received with correct template |
| IT-11 | Gemini chatbot API | Ask MyPetBot a question | Relevant reply; graceful error if the API is down |
| IT-12 | Triage engine ↔ rules DB | Admin edits a rule, then the next triage uses the new version | Result changes accordingly |
| IT-13 | Conflict detector ↔ drug catalogue | Prescribe conflicting drugs | Alert created and shown |
| IT-14 | Cross-role workflow | Owner → Provider → Owner booking lifecycle, then review | All status transitions correct |
| IT-15 | Cross-role workflow | Vet adds vaccination, owner roadmap updates | Roadmap item marked done |

**Figures to capture**
- Figure 5.25 — Integration architecture diagram (frontend, API, DB, Cloudinary, Nominatim, Email, Gemini, Socket.IO)
- Figure 5.26 — Two browsers side by side showing a real-time notification
- Figure 5.27 — Received email notification (appointment or password reset)
- Figure 5.28 — Cloudinary media library showing uploaded images
- Figure 5.29 — Terminal output of `npm test` (all integration tests passing)
- Figure 5.30 — Postman collection run results
- **Table 5.10** — Integration test cases and results
- **Table 5.11** — Backend integration test files (42) and their modules

---

### 5.7 Security Testing (Basic Checks)
**Method:** manual checks in the browser, Postman requests, the existing `security.test.js` and `authorizationMatrix.test.js` suites, `npm audit`, and optionally an **OWASP ZAP** baseline scan.

| ID | Check (OWASP area) | How to test | Expected |
|---|---|---|---|
| ST-01 | Password hashing | Inspect a user in MongoDB | bcrypt hash, no plain text |
| ST-02 | Weak password rejected | Register with "123" | Validation error |
| ST-03 | Unauthenticated access | Open `/owner` while logged out | Redirect to login; API returns 401 |
| ST-04 | Role-based access (frontend) | Owner opens `/admin` | Redirect to `/unauthorized` |
| ST-05 | Role-based access (API) | Owner token calls an admin API | 403 Forbidden |
| ST-06 | Ownership (IDOR) | Owner A requests Owner B's pet ID | 403 / 404 |
| ST-07 | Unverified vet blocked | Pending vet tries to create a medical record | Blocked until approved |
| ST-08 | Suspended account | Suspended user logs in | Account status screen / 403 |
| ST-09 | Brute-force protection | More than 20 logins in 15 minutes | 429 Too Many Requests |
| ST-10 | Rate limits | Forgot password more than 5 times in 15 minutes; emergency, report and registration limits | 429 |
| ST-11 | NoSQL injection | Login with `{"email":{"$gt":""}}` | Rejected (sanitize middleware) |
| ST-12 | XSS | Enter `<script>alert(1)</script>` in pet name or review | Rendered as text, not executed |
| ST-13 | File upload type | Upload `.exe` renamed to `.jpg` | Rejected (magic-byte check) |
| ST-14 | File upload size | Image over 5 MB, document over 10 MB | Rejected |
| ST-15 | Security headers | Check response headers in DevTools | Helmet headers present (CSP, X-Frame-Options and others) |
| ST-16 | CORS | Call the API from an unknown origin | Blocked |
| ST-17 | Token storage and logout | Logout, then check sessionStorage | Tokens cleared |
| ST-18 | Error leakage | Send a malformed request | Generic message plus request ID, no stack trace |
| ST-19 | Audit trail | Admin action | Entry in the audit log |
| ST-20 | Dependency vulnerabilities | `npm audit` on client and server | No high or critical findings |
| ST-21 | Medical record integrity | Edit a record directly in the DB | Hash mismatch detected |

**Figures to capture**
- Figure 5.31 — Unauthorized page when an owner opens an admin URL
- Figure 5.32 — 403 response in Postman for a wrong role
- Figure 5.33 — 429 rate-limit response
- Figure 5.34 — XSS input shown safely as text
- Figure 5.35 — Rejected file-upload error message
- Figure 5.36 — Security headers in DevTools Network tab
- Figure 5.37 — bcrypt-hashed password in MongoDB Compass
- Figure 5.38 — `npm audit` result
- Figure 5.39 — OWASP ZAP scan summary (optional)
- **Table 5.12** — Security test cases and results
- **Table 5.13** — Rate-limit configuration (endpoint, window, max requests)

---

### 5.8 Performance Testing
**Methods and tools:**
1. **Google Lighthouse** (Performance, Accessibility, Best Practices, SEO, PWA) on key pages, mobile and desktop.
2. **Chrome DevTools Network tab:** page load time, bundle size, number of requests.
3. **API load testing** with Artillery, k6 or autocannon: 10, 50 and 100 concurrent users on key endpoints.
4. **Vite production build size** (`npm run build` output).
5. **Database index check:** `npm run verify-db-indexes`, and MongoDB `explain()` on geo and search queries.

| ID | Target | Metric | Suggested target |
|---|---|---|---|
| PT-01 | Login page | Lighthouse Performance | ≥ 80 |
| PT-02 | Owner Dashboard | First Contentful Paint / Largest Contentful Paint | < 1.8s / < 2.5s |
| PT-03 | Nearby Clinics map | Time to render markers | < 3s |
| PT-04 | `POST /auth/login` | Average response at 50 users | < 500 ms |
| PT-05 | `GET /clinics/nearby` (geo query) | p95 response | < 800 ms |
| PT-06 | Triage assessment API | Average response | < 500 ms |
| PT-07 | Appointment slot generation | Response time | < 1s |
| PT-08 | Admin analytics | Response for a 30-day range | < 2s |
| PT-09 | Real-time notification | Delivery latency | < 1s |
| PT-10 | Image upload (2 MB) | Upload time | < 5s |
| PT-11 | Load test, 100 users | Error rate | < 1% |
| PT-12 | Production JS bundle | Size (gzip) | Record it; lazy-loaded routes help |

**Figures to capture**
- Figure 5.40 — Lighthouse report, Owner Dashboard (desktop)
- Figure 5.41 — Lighthouse report, Public Triage (mobile)
- Figure 5.42 — DevTools Network waterfall
- Figure 5.43 — Load-test summary (Artillery / k6 output)
- Figure 5.44 — Response time vs concurrent users (line chart)
- Figure 5.45 — Vite build output (bundle sizes)
- **Table 5.14** — Lighthouse scores per page (Performance, Accessibility, Best Practices, SEO)
- **Table 5.15** — API load-test results (users, average, p95, requests per second, error %)

---

### 5.9 Automated Test Results (re-run and update the numbers)
Run these commands and screenshot the output:
```
cd server && npm test                 # backend tests (interim figure: 700/700)
cd server && npm run test:coverage    # coverage (interim: 82.10% statements, 66.02% branches, 87.45% functions, 83.26% lines)
cd server && npm run lint
cd server && npm run security-check
cd client && npm test                 # 16 frontend test files
cd client && npm run lint
```
- Figure 5.46 — Backend test run summary
- Figure 5.47 — Coverage report (HTML from `server/coverage`)
- Figure 5.48 — Frontend test run summary
- **Table 5.16** — Coverage vs thresholds
- **Table 5.17** — Static analysis and dependency audit results

### 5.10 User Acceptance Testing (UAT)
- One UAT scenario per role (Owner, Vet, Provider, Admin), signed off by testers or the client.
- **Table 5.18** — UAT scenarios, tester role, result and comments.
- **Table 5.19** — User / client feedback summary and the action taken.

### 5.11–5.13 Summary, Issues and Evaluation
- **Table 5.20** — Overall summary: testing type, number of cases, passed, failed, pass %.
- Figure 5.49 — Pie or bar chart of pass/fail by testing type.
- **Table 5.21** — Issues found, severity, fix applied, and retest result.
- Limitations: no formal penetration test, a small usability sample, and load tests run on a local machine rather than production.

---

## Part E — Master List of Figures (Chapter 5)

| Fig. | Title |
|---|---|
| 5.1 | Registration page with validation errors |
| 5.2 | Owner Dashboard after successful login |
| 5.3 | Pet Passport page |
| 5.4 | Public triage result: Critical risk and first-aid guidance |
| 5.5 | Emergency clinic matches with match scores |
| 5.6 | Emergency route map |
| 5.7 | Appointment booking: available slots |
| 5.8 | Prescription drug-conflict alert |
| 5.9 | Medical record amendment history |
| 5.10 | Service booking status timeline |
| 5.11 | Admin verification approval |
| 5.12 | Admin analytics charts |
| 5.13 | MyPetBot chatbot conversation |
| 5.14 | Light and dark theme comparison |
| 5.15 | Form validation messages |
| 5.16 | Empty state and loading skeleton |
| 5.17 | SUS score results chart |
| 5.18 | Usability task success and time chart |
| 5.19 | Lighthouse Accessibility score |
| 5.20 | Owner Dashboard on mobile, tablet and desktop |
| 5.21 | Mobile navigation menu |
| 5.22 | Nearby Clinics map on mobile |
| 5.23 | Admin data table on mobile |
| 5.24 | Cross-browser comparison |
| 5.25 | Integration architecture diagram |
| 5.26 | Real-time notification across two browsers |
| 5.27 | Email notification received |
| 5.28 | Cloudinary media library |
| 5.29 | Backend integration test output |
| 5.30 | Postman collection run |
| 5.31 | Unauthorized page for wrong role |
| 5.32 | 403 Forbidden response in Postman |
| 5.33 | 429 rate-limit response |
| 5.34 | XSS input rendered safely |
| 5.35 | Rejected file upload |
| 5.36 | Security headers (Helmet) |
| 5.37 | Hashed password in database |
| 5.38 | npm audit result |
| 5.39 | OWASP ZAP scan summary (optional) |
| 5.40 | Lighthouse report: Owner Dashboard |
| 5.41 | Lighthouse report: Public Triage (mobile) |
| 5.42 | Network waterfall |
| 5.43 | Load-test summary |
| 5.44 | Response time vs concurrent users |
| 5.45 | Production build bundle sizes |
| 5.46 | Backend test run summary |
| 5.47 | Code coverage report |
| 5.48 | Frontend test run summary |
| 5.49 | Test pass/fail summary chart |

## Part F — Master List of Tables (Chapter 5)

| Table | Title |
|---|---|
| 5.1 | Test environment specification |
| 5.2 | Testing tools and purpose |
| 5.3 | Functional test cases and results |
| 5.4 | Usability task results |
| 5.5 | SUS questionnaire results |
| 5.6 | Heuristic evaluation findings |
| 5.7 | UI checks and results |
| 5.8 | Browser compatibility matrix |
| 5.9 | Responsiveness matrix |
| 5.10 | Integration test cases and results |
| 5.11 | Backend integration test files |
| 5.12 | Security test cases and results |
| 5.13 | Rate-limit configuration |
| 5.14 | Lighthouse scores per page |
| 5.15 | API load-test results |
| 5.16 | Code coverage vs thresholds |
| 5.17 | Static analysis and dependency audit |
| 5.18 | UAT scenarios and results |
| 5.19 | User / client feedback |
| 5.20 | Overall test summary |
| 5.21 | Issues and corrective actions |

---

## Part G — Implementation-Chapter Screenshots (Chapter 4, one per key page)

Good to have in Chapter 4 so Chapter 5 can refer back to them:
Login (P1), Register (P2), Public Triage (P5), Owner Dashboard (O1), Pet Passport (O5),
Health Roadmap (O9), Book Appointment (O11), Emergency Matches (O16), Route Map (O19),
Nearby Clinics (O20), Marketplace (O27), Adoption Marketplace (O32), Vet Dashboard (V1),
Medical Ledger (V6), Create Prescription (V12), Provider Dashboard (S1), Provider
Bookings (S9), Admin Dashboard (A1), Verifications (A6), Triage Rules (A2),
Analytics (A27), Audit Logs (A28), Reports (A31), Notifications dropdown, and Chatbot.
