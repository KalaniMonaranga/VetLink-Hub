# Chapter 5 — Testing and Validation (Full Draft)

> **How to use this draft**
> - Each **📷 SCREENSHOT** box marks where to paste a figure. Take the screenshot while running that test, paste it in, then delete the box.
> - **Actual Result** and **Status** are left blank (`______`). Fill them in only after you run each test. Write "As expected" and "Pass" when it works. If it fails, describe what happened and write "Fail".
> - Page IDs (P1, O5, V6, S10, A27 and so on) match the page inventory in `Final_Report_Testing_Plan.md`.
> - Test accounts: one Owner, one Veterinarian (approved), one Veterinarian (pending), one Service Provider (approved) and one Admin. Create them with `scripts/seedTestAccounts.js`. Seed demo data with `seedDemoClinics.js`, `seedDemoProviders.js`, `seedTriageRules.js`, `seedHealthRules.js` and `seedConflictRules.js`.

---

## 5.1 Introduction

This chapter describes how VetLink-Hub was tested and validated against the requirements in Chapter 2. Testing covered six areas:
(1) functional testing of the core features,
(2) usability and user-interface testing,
(3) compatibility and responsiveness testing,
(4) integration testing,
(5) basic security testing, and
(6) performance testing.

Each area has its own objective, method, tools, test cases, evidence (screenshots) and an evaluation of the results. Manual black-box tests through the user interface are combined with the automated backend test suite (Vitest and Supertest against a real MongoDB replica set) and the frontend component tests (Vitest and React Testing Library).

## 5.2 Test Environment and Tools

**Table 5.1 — Test environment specification**

| Item | Specification |
|---|---|
| Development machine | ______ (CPU / RAM / OS, e.g. Intel i5, 16 GB, Windows 11) |
| Frontend | React 19 + Vite, served with `npm run dev` / `npm run preview` |
| Backend | Node.js ______ , Express 5, served with `npm start` |
| Database | MongoDB (Atlas / local replica set) |
| External services | Cloudinary, Nominatim (OpenStreetMap), SMTP email (Nodemailer), Google Gemini API |
| Browsers | Google Chrome ___, Mozilla Firefox ___, Microsoft Edge ___, Safari (iOS ___) |
| Mobile devices | ______ (Android phone), ______ (iPhone), ______ (tablet) |
| Test accounts | Owner, Veterinarian (approved and pending), Service Provider, Admin |

**Table 5.2 — Testing tools and their purpose**

| Tool | Purpose |
|---|---|
| Vitest | Runs the backend and frontend automated tests |
| Supertest | Sends real HTTP requests to the Express API in tests |
| mongodb-memory-server | Disposable MongoDB replica set used for transaction testing |
| React Testing Library + jsdom | Frontend component tests |
| @vitest/coverage-v8 | Code coverage report |
| Postman | Manual API and security testing |
| Chrome DevTools (Device Mode, Network, Application) | Responsiveness, network timing, headers, storage |
| Google Lighthouse | Performance, accessibility, best-practice and SEO scores |
| Artillery / k6 / autocannon | API load testing |
| WAVE / Lighthouse Accessibility | Accessibility checks |
| ESLint (security plugin) and oxlint | Static code analysis |
| npm audit | Scans dependencies for known vulnerabilities |
| OWASP ZAP (optional) | Automated baseline security scan |
| MongoDB Compass | Checks stored data (hashes, records) |
| Google Forms | SUS usability questionnaire |

---

## 5.3 Functional Testing (Core Features)

### 5.3.1 Objective
To check that every core feature works as set out in the functional requirements, for all four user roles and for guests.

### 5.3.2 Method
Black-box testing through the browser using equivalence partitioning (valid and invalid inputs) and boundary value analysis (for example, password length and file size). Each test case was run on Chrome desktop. The automated backend integration suite (42 files) supports these results.

### 5.3.3 Test Cases

#### A. Authentication and Account Management

> 📷 **SCREENSHOT — Figure 5.1: Registration page with role selection**
> *Capture:* page P2 (`/register`) with the form filled in for a Pet Owner.

| Test ID | Test Scenario | Page | Test Steps | Test Data | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| FT-01 | Register new Pet Owner with valid data | P2 | 1. Open `/register`<br>2. Enter details<br>3. Select role "Pet Owner"<br>4. Click Register | First: Kamal, Last: Perera, Email: owner1@test.com, Password: Test@1234 | Account created; user is redirected to the Owner Dashboard or login | ______ | ______ |
| FT-02 | Register with an existing email | P2 | Repeat FT-01 with the same email | owner1@test.com | Error "Email already registered" (409); no duplicate account | ______ | ______ |
| FT-03 | Register with a password under 8 characters | P2 | Enter a 7-character password and submit | Password: Test@12 | Validation error "Password must be at least 8 characters" | ______ | ______ |
| FT-04 | Register with an invalid email format | P2 | Enter email without "@" | kamal.test.com | Inline validation error; form not submitted | ______ | ______ |
| FT-05 | Register with empty required fields | P2 | Click Register with an empty form | — | Every required field shows an error | ______ | ______ |
| FT-06 | Register Veterinarian | P2 | Select role "Veterinarian" and register | vet1@test.com | Account created; vet dashboard shows "Verification pending" | ______ | ______ |
| FT-07 | Register Service Provider | P2 | Select role "Service Provider" and register | provider1@test.com | Account created; provider profile shows verification required | ______ | ______ |
| FT-08 | Login with valid Owner credentials | P1 | Enter email and password, click Login | owner1@test.com / Test@1234 | Redirected to `/owner` dashboard | ______ | ______ |
| FT-09 | Login redirects each role to its own portal | P1 | Log in as Vet, Provider and Admin in turn | Seeded accounts | Vet → `/veterinarian`, Provider → `/provider`, Admin → `/admin` | ______ | ______ |
| FT-10 | Login with wrong password | P1 | Enter a correct email and a wrong password | Wrong@999 | Error "Invalid email or password"; stays on login | ______ | ______ |
| FT-11 | Login with unregistered email | P1 | Enter an unknown email | nouser@test.com | Same generic error (does not reveal whether the account exists) | ______ | ______ |
| FT-12 | Forgot password request | P3 | Enter a registered email and submit | owner1@test.com | Success message; reset email received | ______ | ______ |
| FT-13 | Reset password with a valid token | P4 | Open the link from the email, enter and confirm the new password | NewPass@123 | Password changed; login with the new password works | ______ | ______ |
| FT-14 | Reset password with mismatched confirmation | P4 | Enter two different passwords | NewPass@123 / NewPass@124 | Error "Passwords do not match" | ______ | ______ |
| FT-15 | Reset with an expired or used token | P4 | Reuse the same reset link | Old token | Error: invalid or expired token | ______ | ______ |
| FT-16 | Logout | Topbar | Click Logout | — | Session cleared; redirected to login; Back button cannot open dashboard data | ______ | ______ |
| FT-17 | Update owner profile | O2 | Edit phone and address, then save | Phone: 0771234567 | Success toast; new values shown after refresh | ______ | ______ |

> 📷 **SCREENSHOT — Figure 5.2: Login validation error (wrong password)**
> *Capture:* page P1 showing the error message from FT-10.

> 📷 **SCREENSHOT — Figure 5.3: Owner Dashboard after successful login**
> *Capture:* page O1 with stat cards and the pets summary.

#### B. Pet Management (Pet Passport)

| Test ID | Test Scenario | Page | Test Steps | Test Data | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| FT-18 | Add a new pet with valid data | O4 | 1. My Pets → Add Pet<br>2. Fill in the form<br>3. Save | Name: Max, Species: Dog, Breed: Labrador, Sex: Male, DOB: 2022-03-10, Weight: 25 kg | Pet created; passport code generated; pet appears in the list | ______ | ______ |
| FT-19 | Add pet with missing name / species | O4 | Leave Name empty and save | — | Validation error; not saved | ______ | ______ |
| FT-20 | Add pet with a future date of birth | O4 | Set DOB in the future | 2030-01-01 | Validation error | ______ | ______ |
| FT-21 | Upload pet photo | O5 / O6 | Choose a JPG or PNG under 5 MB | max.jpg (1.2 MB) | Photo uploaded to Cloudinary and shown on the passport | ______ | ______ |
| FT-22 | View Pet Passport | O5 | Click the pet card | Max | Shows identity, age, allergies, conditions, weight and vaccination summary | ______ | ______ |
| FT-23 | Edit pet details | O6 | Change breed and allergies, then save | Allergies: Penicillin | Passport shows the updated data | ______ | ______ |
| FT-24 | Add weight entry | O7 | Enter weight and date | 26.5 kg | Entry added; history list sorted by date | ______ | ______ |
| FT-25 | Add negative weight | O7 | Enter -5 | -5 | Validation error | ______ | ______ |
| FT-26 | View vaccinations with status | O8 | Open Vaccinations | Seeded vaccinations | Each vaccination shows a status badge (up to date / due soon / overdue) | ______ | ______ |
| FT-27 | Health roadmap generated | O9 | Open Health Roadmap | Labrador, 2 yrs | Timeline of upcoming care items by priority, based on breed and vaccination rules | ______ | ______ |
| FT-28 | Deactivate / remove pet | O3 / O6 | Click Remove and confirm | Max | Confirmation dialog; pet removed from the active list (soft delete) | ______ | ______ |

> 📷 **SCREENSHOT — Figure 5.4: Add Pet form**
> *Capture:* page O4 with the form filled in.

> 📷 **SCREENSHOT — Figure 5.5: Pet Passport page**
> *Capture:* page O5 showing identity, health summary and photo.

> 📷 **SCREENSHOT — Figure 5.6: Pet Health Roadmap timeline**
> *Capture:* page O9.

#### C. Emergency Triage and Emergency Requests

| Test ID | Test Scenario | Page | Test Steps | Test Data | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| FT-29 | Guest public triage without login | P5 | Open `/emergency/triage` while logged out and answer the questions | Mild symptoms | Risk level and first-aid guidance shown with a disclaimer; no login needed | ______ | ______ |
| FT-30 | Triage with critical symptoms | O24 → O26 | Select the pet, answer: not breathing normally / severe bleeding / collapse | Critical answers | Risk = **Critical** (red banner); reasons listed; "seek emergency care now" | ______ | ______ |
| FT-31 | Triage with high-risk symptoms | O24 → O26 | Answer: ate a toxic substance (chocolate) | Toxin ingestion | Risk = **High**; reasons and first-aid shown | ______ | ______ |
| FT-32 | Triage with moderate symptoms | O24 → O26 | Answer: vomiting once, eating normally | Moderate answers | Risk = **Moderate** | ______ | ______ |
| FT-33 | Triage with low-risk symptoms | O24 → O26 | Answer: mild scratching only | Low answers | Risk = **Low**; home-care advice | ______ | ______ |
| FT-34 | Triage progress indicator | O24 | Move through the questions | — | Progress bar updates; Back keeps previous answers | ______ | ______ |
| FT-35 | Triage history | O25 | Open Triage History | After FT-30 to FT-33 | All past assessments listed with date, pet and risk level | ______ | ______ |
| FT-36 | Submit emergency request | O15 | Select pet, describe symptoms, set location, submit | Location: current GPS | Request created; redirected to matched clinics | ______ | ______ |
| FT-37 | Emergency clinic matching | O16 | View matched clinics | — | Clinics ranked by match score (distance, open now, emergency service) | ______ | ______ |
| FT-38 | Select clinic for emergency | O16 | Choose a clinic and confirm | Top clinic | Request sent; status "Pending"; clinic is notified | ______ | ______ |
| FT-39 | Emergency route map | O19 | Open the route from request details | — | Map shows owner location, clinic marker, route, distance and estimated time | ______ | ______ |
| FT-40 | Emergency request list and status | O17 / O18 | Open My Emergency Requests | — | Requests listed with status badges; details page shows the timeline | ______ | ______ |
| FT-41 | Emergency without location permission | O15 | Deny browser location | Denied | Clear message; manual address search offered instead | ______ | ______ |

> 📷 **SCREENSHOT — Figure 5.7: Public (guest) triage questionnaire**
> *Capture:* page P5 mid-questionnaire with the progress bar.

> 📷 **SCREENSHOT — Figure 5.8: Triage result — Critical risk with first-aid guidance**
> *Capture:* page O26 after FT-30.

> 📷 **SCREENSHOT — Figure 5.9: Triage result — Low risk**
> *Capture:* page O26 after FT-33 (to compare with Figure 5.8).

> 📷 **SCREENSHOT — Figure 5.10: Emergency clinic matches with scores**
> *Capture:* page O16.

> 📷 **SCREENSHOT — Figure 5.11: Emergency route map**
> *Capture:* page O19.

#### D. Nearby Clinics and Providers (Maps)

| Test ID | Test Scenario | Page | Test Steps | Test Data | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| FT-42 | Find nearby clinics using current location | O20 | Click "Use my location" and allow | GPS | Map centres on the user; clinic markers and list sorted by distance | ______ | ______ |
| FT-43 | Find clinics by address search | O20 | Type an address and search | "Colombo 07" | Map moves to the address; nearby clinics shown | ______ | ______ |
| FT-44 | Filter clinics (open now / emergency / radius) | O20 | Apply filters | Radius 5 km, Emergency | List and markers update | ______ | ______ |
| FT-45 | No clinics in range | O20 | Search a remote location with a small radius | 1 km | Empty-state message shown | ______ | ______ |
| FT-46 | View clinic profile | O21 | Click a clinic | — | Clinic details, services, hours, images, and a "Book appointment" button | ______ | ______ |
| FT-47 | Find nearby providers | O22 | Open Nearby Providers | — | Providers shown on the map and list | ______ | ______ |
| FT-48 | Provider location privacy | S3 → O22 | Provider sets "approximate location"; owner views the map | Privacy: approximate | Owner sees an approximate area, not the exact address | ______ | ______ |
| FT-49 | View provider public profile | O23 | Click a provider | — | Profile, services, ratings and reviews shown | ______ | ______ |

> 📷 **SCREENSHOT — Figure 5.12: Nearby Clinics map with list and filters**
> *Capture:* page O20.

> 📷 **SCREENSHOT — Figure 5.13: Clinic profile page**
> *Capture:* page O21.

#### E. Appointments

| Test ID | Test Scenario | Page | Test Steps | Test Data | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| FT-50 | Book appointment | O11 | 1. Select pet<br>2. Select clinic<br>3. Select service<br>4. Pick date and available slot<br>5. Review and confirm | Max, Demo Clinic, General Check-up, next Monday 10:00 | Appointment created with status "Requested"; email and notification sent | ______ | ______ |
| FT-51 | Only available slots shown | O11 | Pick a date on which the clinic is closed | Clinic closure date / Sunday | No slots or a "clinic closed" message | ______ | ______ |
| FT-52 | Double booking the same slot | O11 | A second owner books the same slot | Same slot | Slot no longer available or error 409 | ______ | ______ |
| FT-53 | Booking a past date | O11 | Pick yesterday | — | Past dates disabled / validation error | ______ | ______ |
| FT-54 | View appointments list | O10 | Open My Appointments | — | Upcoming and past appointments with status badges | ______ | ______ |
| FT-55 | Reschedule appointment | O13 | Pick a new slot and confirm | New slot | Appointment updated; clinic notified | ______ | ______ |
| FT-56 | Cancel appointment | O12 | Click Cancel and confirm | — | Status becomes "Cancelled by owner"; slot freed | ______ | ______ |
| FT-57 | Cancel a completed appointment | O12 | Try to cancel a completed appointment | Completed appt | Cancel button hidden or error (invalid state transition) | ______ | ______ |
| FT-58 | Vet views patient appointments | V7 | Vet opens a patient's appointments | — | List of that pet's appointments at the vet's clinic | ______ | ______ |

> 📷 **SCREENSHOT — Figure 5.14: Book Appointment — available time slots**
> *Capture:* page O11 at the slot-selection step.

> 📷 **SCREENSHOT — Figure 5.15: Appointment summary / review before confirming**
> *Capture:* page O11, final step.

> 📷 **SCREENSHOT — Figure 5.16: My Appointments list with status badges**
> *Capture:* page O10.

#### F. Veterinarian Features (Clinic, Medical Ledger, Prescriptions, Vaccinations)

| Test ID | Test Scenario | Page | Test Steps | Test Data | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| FT-59 | Vet uploads verification documents | V2 | Upload a licence (PDF) and submit for verification | licence.pdf (2 MB) | Status "Pending verification"; admin notified | ______ | ______ |
| FT-60 | Pending vet cannot use clinical features | V5 / V8 | Pending vet tries to open Patients / create a record | Pending vet | Access blocked with a "verification required" message | ______ | ______ |
| FT-61 | Register clinic | V3 | Fill in clinic details, location, services and hours | Demo Pet Clinic | Clinic created with status "Pending approval" | ______ | ______ |
| FT-62 | Edit clinic and upload clinic image | V4 | Change hours, upload image | clinic.jpg | Updated; image shown | ______ | ______ |
| FT-63 | View patient list | V5 | Open Patients | — | Pets with appointments or access grants listed | ______ | ______ |
| FT-64 | View patient medical ledger | V6 | Click a patient | Max | Patient summary and timeline of medical records | ______ | ______ |
| FT-65 | Create medical record | V8 | Fill in type, diagnosis, treatment and notes, then save | Type: Consultation, Diagnosis: Otitis | Record saved, hash created, shown on the timeline | ______ | ______ |
| FT-66 | Create record with missing diagnosis | V8 | Leave required fields empty | — | Validation error | ______ | ______ |
| FT-67 | Amend medical record | V10 → V9 | Edit diagnosis and give a reason | Reason: "Lab result update" | Amendment saved; original kept; amendment history shown | ______ | ______ |
| FT-68 | Create prescription (no conflict) | V12 | Add drug, dose, frequency and duration | Amoxicillin 250 mg BID 7 days | Prescription created; no alert | ______ | ______ |
| FT-69 | Prescription conflict: allergy | V12 | Prescribe a drug the pet is allergic to | Penicillin (pet allergic) | **Conflict alert** with severity shown before saving | ______ | ______ |
| FT-70 | Prescription conflict: drug interaction | V12 | Prescribe two interacting drugs | Seeded conflicting pair | Interaction alert with severity badge | ______ | ______ |
| FT-71 | Edit / discontinue prescription | V14 / V13 | Change status to discontinued | — | Status updated; owner sees the change | ______ | ______ |
| FT-72 | Add vaccination record | V16 | Enter vaccine, date and next due date | Rabies, today, +1 yr | Record saved as vet-verified; owner page O8 updated | ______ | ______ |
| FT-73 | Edit vaccination record | V17 | Change the batch number | — | Updated | ______ | ______ |
| FT-74 | Vet dashboard statistics | V1 | Open the dashboard | — | Today's appointments, emergency requests and patient counts shown | ______ | ______ |
| FT-75 | Vet accepts emergency request | V1 | Accept an incoming emergency | From FT-38 | Status "Accepted"; owner notified in real time | ______ | ______ |

> 📷 **SCREENSHOT — Figure 5.17: Veterinarian Dashboard**
> *Capture:* page V1.

> 📷 **SCREENSHOT — Figure 5.18: Patient Medical Ledger timeline**
> *Capture:* page V6.

> 📷 **SCREENSHOT — Figure 5.19: Create Medical Record form**
> *Capture:* page V8.

> 📷 **SCREENSHOT — Figure 5.20: Medical record amendment history**
> *Capture:* page V9 after FT-67.

> 📷 **SCREENSHOT — Figure 5.21: Prescription conflict alert (allergy)**
> *Capture:* page V12 during FT-69. **This is a key figure.**

> 📷 **SCREENSHOT — Figure 5.22: Add Vaccination form**
> *Capture:* page V16.

#### G. Service Provider and Marketplace

| Test ID | Test Scenario | Page | Test Steps | Test Data | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| FT-76 | Provider completes profile and verification | S2 | Fill in the business profile, upload documents, submit | business_reg.pdf | Status "Pending verification" | ______ | ______ |
| FT-77 | Create service listing | S5 | Enter title, category, price, duration and image; save as draft | "Dog Grooming – Full", Rs. 3500, 60 min | Listing saved as Draft | ______ | ______ |
| FT-78 | Publish listing | S6 | Click Publish | — | Status "Published"; visible on the owner marketplace | ______ | ______ |
| FT-79 | Pause listing | S6 | Click Pause | — | Hidden from the marketplace | ______ | ______ |
| FT-80 | Listing with invalid price | S5 | Enter a negative price | -100 | Validation error | ______ | ______ |
| FT-81 | Set availability | S8 | Set working days and hours | Mon–Fri 09:00–17:00 | Saved; booking slots follow it | ______ | ______ |
| FT-82 | Owner browses and filters marketplace | O27 | Filter by category / price | Category: Grooming | Matching listings only | ______ | ______ |
| FT-83 | Owner views listing details | O28 | Click a listing | — | Details, price, provider and reviews | ______ | ______ |
| FT-84 | Owner books a service | O29 | Select pet, date and time; confirm | Max, next Tue 11:00 | Booking "Requested"; provider notified | ______ | ______ |
| FT-85 | Provider accepts booking | S10 | Click Accept | — | Status "Accepted"; owner notified | ______ | ______ |
| FT-86 | Provider starts and completes booking | S10 | Start, then Complete | — | Status In progress → Completed; timeline updated | ______ | ______ |
| FT-87 | Provider rejects booking | S10 | Reject with a reason | "Fully booked" | Status "Rejected"; owner sees the reason | ______ | ______ |
| FT-88 | Owner cancels booking | O31 | Cancel a requested booking | — | "Cancelled by owner" | ______ | ______ |
| FT-89 | Provider dashboard statistics | S1 | Open the dashboard | — | Booking counts, pending requests, rating summary | ______ | ______ |

> 📷 **SCREENSHOT — Figure 5.23: Provider Dashboard**
> *Capture:* page S1.

> 📷 **SCREENSHOT — Figure 5.24: Create Service Listing form**
> *Capture:* page S5.

> 📷 **SCREENSHOT — Figure 5.25: Owner Service Marketplace with filters**
> *Capture:* page O27.

> 📷 **SCREENSHOT — Figure 5.26: Service booking timeline (Requested → Completed)**
> *Capture:* page O31 or S10 after FT-86.

#### H. Adoption

| Test ID | Test Scenario | Page | Test Steps | Test Data | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| FT-90 | Provider creates adoption listing with images | S12 | Enter pet details, upload images, publish | "Luna", Cat, 1 yr | Listing visible in the owner adoption marketplace | ______ | ______ |
| FT-91 | Owner browses adoption listings | O32 | Open Adoptions | — | Available pets shown as cards | ______ | ______ |
| FT-92 | Owner applies for adoption | O34 | Fill in the application form and submit | Home type, experience, reason | Application "Submitted"; provider notified | ______ | ______ |
| FT-93 | Duplicate application | O34 | Apply again for the same pet | — | Blocked: "already applied" | ______ | ______ |
| FT-94 | Provider approves application | S16 | Click Approve | — | Application "Approved"; listing marked adopted / reserved; owner notified | ______ | ______ |
| FT-95 | Provider rejects application | S16 | Click Reject with a reason | — | "Rejected"; owner sees the status | ______ | ______ |
| FT-96 | Owner views application status | O35 / O36 | Open My Applications | — | Current status shown with a badge | ______ | ______ |

> 📷 **SCREENSHOT — Figure 5.27: Adoption marketplace**
> *Capture:* page O32.

> 📷 **SCREENSHOT — Figure 5.28: Provider adoption application review**
> *Capture:* page S16.

#### I. Reviews

| Test ID | Test Scenario | Page | Test Steps | Test Data | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| FT-97 | Owner reviews a completed booking | O31 | Select a star rating and comment; submit | 5 stars, "Great service" | Review shown on the provider profile; average rating updated | ______ | ______ |
| FT-98 | Review an uncompleted booking | O31 | Try to review a "Requested" booking | — | Review option not available / error | ______ | ______ |
| FT-99 | Duplicate review | O31 | Review the same booking twice | — | Blocked | ______ | ______ |
| FT-100 | Provider responds to review | S17 | Write a response | "Thank you!" | Response shown under the review | ______ | ______ |

> 📷 **SCREENSHOT — Figure 5.29: Review form and provider response**
> *Capture:* page S17 or O23.

#### J. Administrator

| Test ID | Test Scenario | Page | Test Steps | Test Data | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| FT-101 | Admin dashboard overview | A1 | Log in as Admin | — | Summary cards: users, pending verifications, appointments, emergencies | ______ | ______ |
| FT-102 | Approve veterinarian | A6 → A7 | Open a pending vet, view documents, Approve | vet1@test.com | Vet status "Approved"; vet gets notification and email; clinical features unlocked | ______ | ______ |
| FT-103 | Reject provider with a reason | A8 | Reject with a reason | "Document unclear" | Provider status "Rejected"; reason shown to the provider | ______ | ______ |
| FT-104 | Approve clinic | A11 → A12 | Approve a pending clinic | Demo Pet Clinic | Clinic active; visible in the nearby search | ______ | ______ |
| FT-105 | Search / filter users | A9 | Search by email; filter by role | "owner1" | Matching users only; pagination works | ______ | ______ |
| FT-106 | Suspend user | A10 | Click Suspend and confirm | owner1 | Status "Suspended"; that user cannot log in (account status screen) | ______ | ______ |
| FT-107 | Reactivate user | A10 | Click Activate | owner1 | User can log in again | ______ | ______ |
| FT-108 | Create triage rule | A3 | Add a symptom rule with risk weight | "Seizure → Critical" | Rule saved; listed in A2 | ______ | ______ |
| FT-109 | Edit triage rule creates a new version | A3 → A5 | Edit the rule, then open Versions | — | New version number; old version kept in history | ______ | ______ |
| FT-110 | Monitor appointments / emergencies | A13 / A15 | Filter by status and date range | Last 7 days | Filtered list; details page opens | ______ | ______ |
| FT-111 | Moderate service / adoption listing | A17 / A21 | Suspend an inappropriate listing | — | Listing hidden from the marketplace | ______ | ______ |
| FT-112 | Hide / restore review | A26 | Hide a review, then restore it | — | Review hidden from the public view, then visible again | ______ | ______ |
| FT-113 | Analytics with date range | A27 | Choose a date range | Last 30 days | Bar / line charts update | ______ | ______ |
| FT-114 | Generate CSV report | A31 → A32 | Choose report type and range; generate; download | Appointments, last month | Report created; CSV downloads and opens in Excel | ______ | ______ |
| FT-115 | Audit log of admin actions | A28 → A29 | Open Audit Logs after FT-102 to FT-106 | — | Each admin action logged with actor, time, entity and action | ______ | ______ |

> 📷 **SCREENSHOT — Figure 5.30: Admin Dashboard**
> *Capture:* page A1.

> 📷 **SCREENSHOT — Figure 5.31: Veterinarian verification review (documents and approve)**
> *Capture:* page A7.

> 📷 **SCREENSHOT — Figure 5.32: User management with Suspend action**
> *Capture:* page A10.

> 📷 **SCREENSHOT — Figure 5.33: Suspended-account screen shown to the user**
> *Capture:* screen after FT-106 login attempt.

> 📷 **SCREENSHOT — Figure 5.34: Triage rule version history**
> *Capture:* page A5.

> 📷 **SCREENSHOT — Figure 5.35: Admin analytics charts**
> *Capture:* page A27.

> 📷 **SCREENSHOT — Figure 5.36: Generated CSV report opened in Excel**
> *Capture:* the downloaded file from FT-114.

> 📷 **SCREENSHOT — Figure 5.37: Audit logs list**
> *Capture:* page A28.

#### K. Notifications and Chatbot

| Test ID | Test Scenario | Page | Test Steps | Test Data | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| FT-116 | Notification bell unread count | Topbar | Trigger an event (e.g. booking accepted) | — | Bell badge count increases | ______ | ______ |
| FT-117 | Open notification dropdown and follow a link | Topbar | Click the bell, then a notification | — | Goes to the related page; marked as read | ______ | ______ |
| FT-118 | Mark all as read | O37 | Click "Mark all as read" | — | Unread count = 0 | ______ | ______ |
| FT-119 | Browser push notification setting | O37 | Enable browser notifications | Allow | Desktop notification appears for a new event | ______ | ______ |
| FT-120 | Chatbot answers a system question | Widget | Ask "How do I book an appointment?" | — | Relevant step-by-step answer | ______ | ______ |
| FT-121 | Chatbot empty message | Widget | Click Send with an empty input | "" | Nothing sent | ______ | ______ |

> 📷 **SCREENSHOT — Figure 5.38: Notification dropdown with unread badge**
> *Capture:* the topbar bell opened.

> 📷 **SCREENSHOT — Figure 5.39: MyPetBot chatbot conversation**
> *Capture:* the chatbot widget open during FT-120.

### 5.3.4 Functional Testing Summary

**Table 5.3 — Functional testing summary by module**

| Module | Test IDs | No. of Cases | Passed | Failed | Pass % |
|---|---|---|---|---|---|
| Authentication and Account | FT-01 – FT-17 | 17 | ___ | ___ | ___ |
| Pet Management | FT-18 – FT-28 | 11 | ___ | ___ | ___ |
| Triage and Emergency | FT-29 – FT-41 | 13 | ___ | ___ | ___ |
| Maps (Clinics / Providers) | FT-42 – FT-49 | 8 | ___ | ___ | ___ |
| Appointments | FT-50 – FT-58 | 9 | ___ | ___ | ___ |
| Veterinarian | FT-59 – FT-75 | 17 | ___ | ___ | ___ |
| Provider and Marketplace | FT-76 – FT-89 | 14 | ___ | ___ | ___ |
| Adoption | FT-90 – FT-96 | 7 | ___ | ___ | ___ |
| Reviews | FT-97 – FT-100 | 4 | ___ | ___ | ___ |
| Administrator | FT-101 – FT-115 | 15 | ___ | ___ | ___ |
| Notifications and Chatbot | FT-116 – FT-121 | 6 | ___ | ___ | ___ |
| **Total** | | **121** | ___ | ___ | ___ |

---

## 5.4 Usability and User Interface Testing

### 5.4.1 Objective
To judge how easily real users can complete key tasks, and whether the interface is consistent, clear and accessible.

### 5.4.2 Method
1. **Task-based usability testing** with ___ participants (suggested 5–8: pet owners, a vet or vet student, and a pet-service worker). Each participant did the tasks without help while the researcher recorded task success, time and errors (think-aloud protocol).
2. **System Usability Scale (SUS)**, a standard 10-item questionnaire filled in after the session (Brooke, 1996). A score of 68 or more is above average.
3. **Heuristic evaluation** against Nielsen's 10 usability heuristics (Nielsen, 1994).
4. **UI consistency and accessibility checks** with Lighthouse Accessibility and WAVE, plus keyboard-only navigation.

**Table 5.4 — Participant profile**

| Participant | Role tested | Age group | Tech experience | Pet owner? |
|---|---|---|---|---|
| U1 | Owner | ___ | ___ | ___ |
| U2 | Owner | ___ | ___ | ___ |
| U3 | Owner | ___ | ___ | ___ |
| U4 | Veterinarian | ___ | ___ | ___ |
| U5 | Service Provider | ___ | ___ | ___ |
| U6 | Admin | ___ | ___ | ___ |

### 5.4.3 Task-Based Usability Test Cases

| Test ID | Task given to the participant | Pages | Success criteria | Success rate | Avg. time (s) | Avg. errors | Observations |
|---|---|---|---|---|---|---|---|
| UT-01 | Create an account and add your pet "Max" | P2, O4 | Pet visible in My Pets | ___ | ___ | ___ | ______ |
| UT-02 | Find when your pet's next vaccination is due | O5, O8 | States the correct due date | ___ | ___ | ___ | ______ |
| UT-03 | Record your pet's new weight | O7 | Entry added | ___ | ___ | ___ | ______ |
| UT-04 | "Your dog ate chocolate": check how urgent it is and find the nearest emergency clinic | O24, O26, O16, O19 | Reaches the route map | ___ | ___ | ___ | ______ |
| UT-05 | Book a vet check-up for next week | O11 | Appointment created | ___ | ___ | ___ | ______ |
| UT-06 | Reschedule that appointment to another day | O13 | Updated | ___ | ___ | ___ | ______ |
| UT-07 | Book a grooming service | O27–O29 | Booking requested | ___ | ___ | ___ | ______ |
| UT-08 | Apply to adopt a cat | O32–O34 | Application submitted | ___ | ___ | ___ | ______ |
| UT-09 | (Vet) Add a consultation record and a prescription for Max | V6, V8, V12 | Both saved | ___ | ___ | ___ | ______ |
| UT-10 | (Provider) Create and publish a new service | S5, S6 | Listing published | ___ | ___ | ___ | ______ |
| UT-11 | (Provider) Accept and complete a booking | S9, S10 | Completed | ___ | ___ | ___ | ______ |
| UT-12 | (Admin) Approve a pending veterinarian | A6, A7 | Approved | ___ | ___ | ___ | ______ |
| UT-13 | (Admin) Download last month's appointment report | A31 | CSV downloaded | ___ | ___ | ___ | ______ |

> 📷 **SCREENSHOT — Figure 5.40: Usability task success rate and average time (bar chart)**
> *Create:* a chart in Excel from the table above.

### 5.4.4 SUS Questionnaire Results

**SUS questions** (rated 1 = Strongly disagree to 5 = Strongly agree):
1. I think that I would like to use this system frequently.
2. I found the system unnecessarily complex.
3. I thought the system was easy to use.
4. I think that I would need the support of a technical person to be able to use this system.
5. I found the various functions in this system were well integrated.
6. I thought there was too much inconsistency in this system.
7. I would imagine that most people would learn to use this system very quickly.
8. I found the system very cumbersome to use.
9. I felt very confident using the system.
10. I needed to learn a lot of things before I could get going with this system.

**Scoring:** for odd items, subtract 1 from the score. For even items, subtract the score from 5. Add the results and multiply by 2.5. The final score is out of 100.

**Table 5.5 — SUS results**

| Participant | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Q10 | SUS Score |
|---|---|---|---|---|---|---|---|---|---|---|---|
| U1 | | | | | | | | | | | ___ |
| U2 | | | | | | | | | | | ___ |
| U3 | | | | | | | | | | | ___ |
| U4 | | | | | | | | | | | ___ |
| U5 | | | | | | | | | | | ___ |
| U6 | | | | | | | | | | | ___ |
| **Average** | | | | | | | | | | | **___** |

**Interpretation scale:** below 51 is poor, 51–67 is OK, 68–80 is good, and above 80 is excellent.

> 📷 **SCREENSHOT — Figure 5.41: SUS score per participant (bar chart with the 68 average line)**

> 📷 **SCREENSHOT — Figure 5.42: Google Form SUS questionnaire / response summary**

### 5.4.5 Heuristic Evaluation

**Table 5.6 — Nielsen heuristic evaluation**

| # | Heuristic | How VetLink-Hub addresses it | Example page | Issue found | Severity (0–4) |
|---|---|---|---|---|---|
| H1 | Visibility of system status | Loading skeletons, toasts, status badges, triage progress bar, connection banner | O3, O24 | ______ | ___ |
| H2 | Match between system and real world | Pet-care terms (Passport, Vaccinations, Roadmap); risk colours (green → red) | O5, O26 | ______ | ___ |
| H3 | User control and freedom | Back in the triage steps, cancel / reschedule, confirm dialogs | O13, O24 | ______ | ___ |
| H4 | Consistency and standards | Shared layouts, Sidebar / Topbar, same badge style in every portal | All | ______ | ___ |
| H5 | Error prevention | Zod form validation, disabled past dates, conflict alerts before prescribing | O11, V12 | ______ | ___ |
| H6 | Recognition rather than recall | Pet / clinic selectors, saved pets, notification links | O11 | ______ | ___ |
| H7 | Flexibility and efficiency of use | Dashboard shortcuts, filters, search, chatbot | O1, A9 | ______ | ___ |
| H8 | Aesthetic and minimalist design | Card layouts, clean dashboards, light / dark theme | O1 | ______ | ___ |
| H9 | Help users recognise and recover from errors | Specific inline errors, error pages (403 / 404), map fallback | P1, P6 | ______ | ___ |
| H10 | Help and documentation | MyPetBot chatbot, triage disclaimer and first-aid guidance | Widget | ______ | ___ |

### 5.4.6 UI Consistency and Accessibility Test Cases

| Test ID | UI Check | Pages | Test Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| UI-01 | Layout consistency | All portals | Move between pages in each portal | Same sidebar, topbar, spacing and fonts | ______ | ______ |
| UI-02 | Inline form validation | P2, O4, V8, S5 | Submit invalid forms | Clear, field-specific red messages | ______ | ______ |
| UI-03 | Loading states | O3, O20, A9 | Throttle the network to "Slow 3G" | Skeleton / loader shown, not a blank screen | ______ | ______ |
| UI-04 | Empty states | O3, O10, O17 | New account with no data | Friendly empty-state message and action button | ______ | ______ |
| UI-05 | Error state | Any list | Stop the backend server | Error message with retry; app does not crash | ______ | ______ |
| UI-06 | Toast feedback | O4, O17 | Save / delete actions | Success / error toast appears and auto-hides | ______ | ______ |
| UI-07 | Status badges use colour plus text | O10, O26, S9 | Look at the badges | Status readable without relying on colour alone | ______ | ______ |
| UI-08 | Light / dark theme toggle | All | Click the theme toggle | Whole UI switches; text readable; choice kept after reload | ______ | ______ |
| UI-09 | Confirm dialog for destructive actions | O12, A10 | Cancel / Suspend | Confirmation dialog shown first | ______ | ______ |
| UI-10 | Triage disclaimer visible | P5, O26 | View a triage result | "Not a substitute for a vet" disclaimer visible | ______ | ______ |
| UI-11 | Keyboard navigation | P1, O11 | Use Tab / Enter only | All controls reachable; visible focus outline | ______ | ______ |
| UI-12 | Screen-reader labels | Chatbot, buttons | Inspect with WAVE | Buttons and dialogs have aria-labels | ______ | ______ |
| UI-13 | Colour contrast | P1, O1 (both themes) | Lighthouse Accessibility | No contrast errors; score ≥ 90 | ______ | ______ |
| UI-14 | 404 and 403 pages | P6, P7 | Open an unknown URL / restricted URL | Friendly page with a link back home | ______ | ______ |
| UI-15 | Offline / connection banner | Any | Turn off Wi-Fi | "Connection lost" banner; clears on reconnect | ______ | ______ |

> 📷 **SCREENSHOT — Figure 5.43: Light theme vs dark theme (same page side by side)**
> *Capture:* page O1 in both themes.

> 📷 **SCREENSHOT — Figure 5.44: Inline form validation messages**
> *Capture:* page O4 or P2 with errors.

> 📷 **SCREENSHOT — Figure 5.45: Empty state and loading skeleton**

> 📷 **SCREENSHOT — Figure 5.46: Lighthouse Accessibility score**

> 📷 **SCREENSHOT — Figure 5.47: 404 Not Found / Unauthorized page**

### 5.4.7 Usability Findings
Summarise here: average SUS score, tasks with the lowest success, main user comments, and the changes made as a result.

**Table 5.7 — Usability issues and improvements**

| Issue reported by users | Affected page | Change made | Retested? |
|---|---|---|---|
| ______ | ______ | ______ | ______ |

---

## 5.5 Compatibility and Responsiveness Testing

### 5.5.1 Objective
To make sure VetLink-Hub works correctly on the main browsers and on all screen sizes, from small phones to large desktop monitors, because pet owners often use the emergency features on mobile.

### 5.5.2 Method
Manual testing on real devices and browsers, plus Chrome DevTools Device Mode. The stylesheet uses responsive breakpoints at **480px, 768px and 900px**. Below 900px the sidebar is replaced by mobile navigation. Each page was checked at widths on both sides of each breakpoint.

### 5.5.3 Browser Compatibility Testing

**Table 5.8 — Browser compatibility matrix** (✔ = works, ✖ = fails, ◐ = minor issue)

| Test ID | Feature | Chrome | Firefox | Edge | Safari (iOS) | Chrome (Android) |
|---|---|---|---|---|---|---|
| BC-01 | Login / Register / Logout | | | | | |
| BC-02 | Owner Dashboard and Pet Passport | | | | | |
| BC-03 | Triage questionnaire and result | | | | | |
| BC-04 | Leaflet maps (clinics, route) | | | | | |
| BC-05 | Browser geolocation ("Use my location") | | | | | |
| BC-06 | Image / PDF upload | | | | | |
| BC-07 | Date / time pickers (booking) | | | | | |
| BC-08 | Real-time notifications (WebSocket) | | | | | |
| BC-09 | Browser push notifications | | | | | |
| BC-10 | Light / dark theme | | | | | |
| BC-11 | Chatbot widget | | | | | |
| BC-12 | Admin charts (analytics) | | | | | |
| BC-13 | CSV report download | | | | | |
| BC-14 | Vet / Provider / Admin dashboards | | | | | |

> 📷 **SCREENSHOT — Figure 5.48: Same page (Pet Passport) in Chrome, Firefox and Edge**

> 📷 **SCREENSHOT — Figure 5.49: Application running in Safari on iPhone**

### 5.5.4 Responsiveness Testing

**Table 5.9 — Screen sizes tested**

| Category | Device example | Viewport (px) |
|---|---|---|
| Small phone | Galaxy S8 / small Android | 360 × 740 |
| Phone | iPhone 12/13/14 | 390 × 844 |
| Tablet (portrait) | iPad | 768 × 1024 |
| Laptop | 14" laptop | 1366 × 768 |
| Desktop | 24" monitor | 1920 × 1080 |

**Table 5.10 — Responsiveness matrix per page** (✔ / ✖ / ◐)

| Test ID | Page | 360 | 390 | 768 | 1366 | 1920 |
|---|---|---|---|---|---|---|
| RS-01 | Login / Register (P1, P2) | | | | | |
| RS-02 | Public Triage (P5) | | | | | |
| RS-03 | Owner Dashboard (O1) | | | | | |
| RS-04 | My Pets / Pet Passport (O3, O5) | | | | | |
| RS-05 | Book Appointment (O11) | | | | | |
| RS-06 | Triage Result (O26) | | | | | |
| RS-07 | Emergency Matches / Route Map (O16, O19) | | | | | |
| RS-08 | Nearby Clinics Map (O20) | | | | | |
| RS-09 | Marketplace / Adoption (O27, O32) | | | | | |
| RS-10 | Vet Dashboard / Medical Ledger (V1, V6) | | | | | |
| RS-11 | Create Prescription (V12) | | | | | |
| RS-12 | Provider Dashboard / Bookings (S1, S9) | | | | | |
| RS-13 | Admin Dashboard (A1) | | | | | |
| RS-14 | Admin data tables (A9, A13, A28) | | | | | |
| RS-15 | Admin Analytics charts (A27) | | | | | |
| RS-16 | Notifications page and dropdown | | | | | |

**Table 5.11 — Responsive behaviour test cases**

| Test ID | Check | Test Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| CR-01 | Sidebar → mobile navigation | Resize below 900px | Sidebar hidden; mobile menu / bottom nav appears and works | ______ | ______ |
| CR-02 | Data tables on small screens | Open A9 at 360px | Table scrolls horizontally or stacks; nothing cut off | ______ | ______ |
| CR-03 | Map usability on touch | O20 on a phone | Pinch-zoom, drag and marker tap all work | ______ | ______ |
| CR-04 | Forms on mobile | O4, O11 on a phone | Full-width inputs; correct keyboard (email / number) | ______ | ______ |
| CR-05 | Dashboard cards reflow | O1 at 360 / 768 / 1366 | Cards change from 1 to 2 to 3–4 columns | ______ | ______ |
| CR-06 | Chatbot widget on mobile | Open the chatbot at 360px | Panel fits the screen; input not hidden by the keyboard | ______ | ______ |
| CR-07 | Landscape orientation | Rotate the phone | Layout adjusts; no horizontal overflow | ______ | ______ |
| CR-08 | Browser zoom to 200% | Ctrl + on desktop | Content still readable and usable | ______ | ______ |
| CR-09 | Images scale | O5, O32 | Pet / listing images keep their aspect ratio | ______ | ______ |
| CR-10 | Touch target size | Buttons on a phone | Buttons are at least about 44px; easy to tap | ______ | ______ |

> 📷 **SCREENSHOT — Figure 5.50: Owner Dashboard at mobile, tablet and desktop sizes (three-up)**

> 📷 **SCREENSHOT — Figure 5.51: Mobile navigation menu open**

> 📷 **SCREENSHOT — Figure 5.52: Nearby Clinics map on a mobile phone**

> 📷 **SCREENSHOT — Figure 5.53: Triage result on mobile**

> 📷 **SCREENSHOT — Figure 5.54: Admin data table on a mobile screen**

> 📷 **SCREENSHOT — Figure 5.55: Chrome DevTools Device Mode testing**

---

## 5.6 Integration Testing

### 5.6.1 Objective
To check that the separate parts of VetLink-Hub work together correctly: the React frontend, the Express API, the MongoDB database, the Socket.IO real-time layer, and the external services (Cloudinary, Nominatim / OpenStreetMap, the email service and the Gemini chatbot API).

### 5.6.2 Method
- **Automated integration testing:** 42 backend test files send real HTTP requests (Supertest) through the full middleware chain (authentication, role checks, validation, controller, service, database) against a real MongoDB replica set. External services are mocked to keep tests repeatable.
- **Manual end-to-end integration testing:** the full system is run, and cross-role workflows are tested with two browsers open side by side, for example Owner in Chrome and Provider in Firefox.
- **API testing** with Postman.

> 📷 **SCREENSHOT — Figure 5.56: System integration diagram**
> *Draw:* React client ↔ REST API (Express) ↔ MongoDB; Socket.IO channel; Cloudinary; Nominatim / OSM; SMTP email; Gemini API.

### 5.6.3 Integration Test Cases

| Test ID | Integration Point | Test Scenario | Test Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| IT-01 | Frontend ↔ REST API | Pages load data from the API | Open O1, V1, S1 and A1; watch the Network tab | API calls return 200 with `{success, message, data}`; data shown | ______ | ______ |
| IT-02 | Auth tokens ↔ API | Automatic token refresh | Wait for the access token to expire (or delete it), then click around | Refresh token gets a new access token; user stays logged in | ______ | ______ |
| IT-03 | Frontend routing ↔ role | Role-protected routes | Owner types `/veterinarian` | Redirected to `/unauthorized` | ______ | ______ |
| IT-04 | API ↔ MongoDB (transactions) | Concurrent slot booking | Two owners book the same slot at the same time (two browsers) | Only one succeeds; the other gets a conflict error | ______ | ______ |
| IT-05 | API ↔ MongoDB | Data persistence | Create a pet, then check MongoDB Compass | Document stored with the correct fields and owner reference | ______ | ______ |
| IT-06 | Socket.IO | Real-time booking notification | Owner books a service (browser A); provider is logged in (browser B) | Provider receives the notification instantly without refresh | ______ | ______ |
| IT-07 | Socket.IO | Real-time status update | Provider accepts the booking (B) | Owner booking page updates live (A) | ______ | ______ |
| IT-08 | Socket.IO | Verification decision | Admin approves a vet | Vet dashboard shows "Approved" live | ______ | ______ |
| IT-09 | Socket.IO | Emergency request to clinic | Owner sends an emergency request | Clinic vet gets an instant alert | ______ | ______ |
| IT-10 | Socket.IO | Multi-tab sync | Open the app in two tabs; read a notification in one | Unread count updates in both tabs | ______ | ______ |
| IT-11 | Socket.IO | Reconnection | Disconnect the network for 30s, then reconnect | Banner shown, then reconnects automatically; missed notifications load | ______ | ______ |
| IT-12 | Cloudinary | Pet photo upload | Upload a photo on O5 | Image stored in Cloudinary; URL saved in the DB; image shown | ______ | ______ |
| IT-13 | Cloudinary | Photo replace / delete | Replace the photo | New image shown; old asset deleted from Cloudinary | ______ | ______ |
| IT-14 | Cloudinary | Verification documents (private) | Vet uploads a PDF; admin views it | Admin can view it through a secure link; not publicly listed | ______ | ______ |
| IT-15 | Nominatim (geocoding) | Address search | Search "Kandy" on O20 | Coordinates returned; map centres there | ______ | ______ |
| IT-16 | Leaflet / OpenStreetMap | Map tiles and markers | Open O20 and O19 | Tiles load; clinic markers and route line drawn | ______ | ______ |
| IT-17 | Email (Nodemailer) | Appointment created email | Book an appointment | Email received with the correct details and template | ______ | ______ |
| IT-18 | Email | Status change email | Clinic confirms / cancels | Status email received | ______ | ______ |
| IT-19 | Email | Password reset email | Forgot password | Email with a working reset link | ______ | ______ |
| IT-20 | Email | Verification decision email | Admin approves / rejects | Email received by the vet / provider | ______ | ______ |
| IT-21 | Gemini API (chatbot) | Chatbot reply | Ask MyPetBot a question | Relevant reply returned | ______ | ______ |
| IT-22 | Gemini API failure | Chatbot error handling | Disable the API key / network | Friendly error message; app keeps working | ______ | ______ |
| IT-23 | Triage engine ↔ rules DB | Rule change affects results | Admin edits a rule (A3); owner runs triage | New rule version applied to the result | ______ | ______ |
| IT-24 | Conflict detector ↔ drug catalogue | Conflict detection | Vet prescribes a conflicting drug | Alert created, stored and shown | ______ | ______ |
| IT-25 | Vaccination ↔ health roadmap | Cross-module update | Vet adds a vaccination (V16) | Owner roadmap (O9) shows the item completed / next due date | ______ | ______ |
| IT-26 | End-to-end: appointment | Owner → Vet | Book → vet confirms → vet completes → adds medical record | All statuses update; record visible to the vet; owner notified at each step | ______ | ______ |
| IT-27 | End-to-end: marketplace | Owner → Provider → Owner | Book → accept → start → complete → review → provider responds | Full lifecycle works; rating average updates | ______ | ______ |
| IT-28 | End-to-end: adoption | Provider → Owner → Provider | Create listing → owner applies → provider approves | Statuses update on both sides; notifications sent | ______ | ______ |
| IT-29 | End-to-end: emergency | Owner → Vet | Triage → emergency request → clinic match → vet accepts → route | Whole emergency flow works | ______ | ______ |
| IT-30 | End-to-end: onboarding | Vet → Admin → Vet | Register → upload docs → admin approves → register clinic → admin approves clinic | Vet can then receive appointments | ______ | ______ |

> 📷 **SCREENSHOT — Figure 5.57: Two browsers side by side showing a real-time notification (IT-06)**
> **This is a key figure.**

> 📷 **SCREENSHOT — Figure 5.58: Email notification received (appointment / password reset)**

> 📷 **SCREENSHOT — Figure 5.59: Cloudinary media library with uploaded images**

> 📷 **SCREENSHOT — Figure 5.60: MongoDB Compass showing stored documents**

> 📷 **SCREENSHOT — Figure 5.61: Postman API request and response**

> 📷 **SCREENSHOT — Figure 5.62: Network tab showing the WebSocket connection (Socket.IO frames)**

### 5.6.4 Automated Integration Test Results

Run `cd server && npm test` and `npm run test:coverage`.

**Table 5.12 — Automated test results**

| Suite | Test files | Test cases | Passed | Failed | Duration |
|---|---|---|---|---|---|
| Backend integration (Vitest + Supertest) | 42 | ___ | ___ | ___ | ___ |
| Frontend components (Vitest + RTL) | 16 | ___ | ___ | ___ | ___ |

**Table 5.13 — Code coverage vs thresholds**

| Metric | Threshold | Achieved |
|---|---|---|
| Statements | 75% | ___ |
| Branches | 65% | ___ |
| Functions | 75% | ___ |
| Lines | 75% | ___ |

> 📷 **SCREENSHOT — Figure 5.63: Backend test run output (all tests passing)**

> 📷 **SCREENSHOT — Figure 5.64: Code coverage report**

> 📷 **SCREENSHOT — Figure 5.65: Frontend test run output**

---

## 5.7 Security Testing (Basic Checks)

### 5.7.1 Objective
To check that VetLink-Hub protects user accounts and sensitive veterinary and medical data against common web risks from the OWASP Top 10 (OWASP, 2021): broken access control, injection, authentication failures, security misconfiguration and vulnerable components.

### 5.7.2 Method
Manual checks with the browser and Postman, the automated `security.test.js` and `authorizationMatrix.test.js` suites, `npm audit` for dependencies, ESLint with `eslint-plugin-security`, and (optionally) an OWASP ZAP baseline scan.

**Table 5.14 — Security controls implemented**

| Control | Implementation |
|---|---|
| Password storage | bcrypt hashing |
| Authentication | JWT access token plus refresh token, stored in sessionStorage (cleared on logout) |
| Authorisation | Role middleware (Owner / Vet / Provider / Admin) plus ownership checks plus "approved vet / provider / clinic" middleware |
| Input validation | Validator per module (backend) plus Zod schemas (frontend) |
| NoSQL injection | `sanitizeRequestMiddleware` rejects keys starting with `$` or containing `.` |
| XSS | React output escaping plus `escapeHtml` in email templates |
| HTTP headers | Helmet |
| CORS | Allow-list of origins |
| Rate limiting | See Table 5.15 |
| File upload | Multer MIME filter plus magic-byte (`file-type`) check; images: JPG / PNG / WEBP ≤ 5 MB; documents: PDF / JPG / PNG ≤ 10 MB |
| Data integrity | Medical record hash plus amendment history |
| Accountability | Audit log of admin and sensitive actions |
| Error handling | Generic error messages plus request ID; no stack traces |

**Table 5.15 — Rate-limit configuration**

| Limiter | Window | Max requests |
|---|---|---|
| General API | 15 min | 300 |
| Login (auth) | 15 min | 20 |
| Registration | 1 hour | 10 |
| Refresh token | 15 min | 30 |
| Password change | 1 hour | 5 |
| Forgot password | 15 min | 5 |
| Reset password | 15 min | 10 |
| Report generation | 15 min | 10 |
| Emergency request | 15 min | 20 |
| Public triage (guest) | 15 min | 10 |

### 5.7.3 Security Test Cases

| Test ID | OWASP Category | Test Scenario | Test Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| ST-01 | A07 Auth failures | Password stored hashed | Register, then view the user in MongoDB Compass | Password field is a bcrypt hash (`$2b$...`), never plain text | ______ | ______ |
| ST-02 | A07 | Weak password rejected | Register with "1234567" | Rejected (minimum 8 characters) | ______ | ______ |
| ST-03 | A07 | Generic login error | Wrong password vs unknown email | Same message for both (no user enumeration) | ______ | ______ |
| ST-04 | A07 | Brute-force protection | Send more than 20 login attempts in 15 minutes (Postman Runner) | HTTP **429 Too Many Requests** | ______ | ______ |
| ST-05 | A07 | Forgot-password abuse | More than 5 forgot-password requests in 15 minutes | HTTP 429 | ______ | ______ |
| ST-06 | A07 | Logout clears tokens | Logout, then check DevTools → Application → Session Storage | `vetlink_access_token` and refresh token removed | ______ | ______ |
| ST-07 | A07 | Tampered / invalid JWT | Change one character of the token and call `/api/v1/pets` | HTTP 401 Unauthorized | ______ | ______ |
| ST-08 | A07 | No token | Call `GET /api/v1/pets` without the Authorization header | HTTP 401 | ______ | ______ |
| ST-09 | A01 Access control | Frontend route protection | Logged out, open `/owner/pets` | Redirected to `/login` | ______ | ______ |
| ST-10 | A01 | Wrong-role page access | Owner opens `/admin/users` | Redirected to `/unauthorized` | ______ | ______ |
| ST-11 | A01 | Wrong-role API access | Owner token calls `GET /api/v1/admin/users` | HTTP **403 Forbidden** | ______ | ______ |
| ST-12 | A01 | IDOR: another owner's pet | Owner B calls `GET /api/v1/pets/{OwnerA_petId}` | 403 / 404; no data leaked | ______ | ______ |
| ST-13 | A01 | IDOR: another owner's appointment | Owner B opens `/owner/appointments/{A's id}` | Access denied / not found | ______ | ______ |
| ST-14 | A01 | Unapproved vet blocked | Pending vet calls the create-medical-record API | 403 "verification required" | ______ | ______ |
| ST-15 | A01 | Vet without access to a pet | Vet requests a pet with no appointment / access grant | 403 | ______ | ______ |
| ST-16 | A01 | Suspended user | Admin suspends a user; user tries to log in / use an existing token | Blocked; account status screen | ______ | ______ |
| ST-17 | A01 | Mass assignment | Owner sends `{"role":"admin"}` on profile update | Role unchanged; protected fields ignored or rejected | ______ | ______ |
| ST-18 | A03 Injection | NoSQL injection on login | POST `/api/v1/auth/login` with `{"email":{"$gt":""},"password":{"$gt":""}}` | HTTP 400; login fails | ______ | ______ |
| ST-19 | A03 | NoSQL injection in query | `GET ...?status[$ne]=x` | Rejected by sanitize middleware | ______ | ______ |
| ST-20 | A03 | Stored XSS | Pet name / review text: `<script>alert('XSS')</script>` | Shown as plain text; no alert popup | ______ | ______ |
| ST-21 | A03 | XSS in HTML attribute | `<img src=x onerror=alert(1)>` in care notes | Shown as text; not executed | ______ | ______ |
| ST-22 | A04 Insecure design | Upload executable disguised as an image | Rename `test.exe` to `test.jpg` and upload | Rejected (magic-byte check) | ______ | ______ |
| ST-23 | A04 | Upload wrong type | Upload `.gif` / `.docx` as a pet photo | Rejected: only JPG / PNG / WEBP | ______ | ______ |
| ST-24 | A04 | Oversized image | Upload an image larger than 5 MB | Rejected: file too large | ______ | ______ |
| ST-25 | A04 | Oversized document | Upload a PDF larger than 10 MB | Rejected | ______ | ______ |
| ST-26 | A05 Misconfiguration | Security headers | DevTools → Network → response headers | Helmet headers present (Content-Security-Policy, X-Content-Type-Options: nosniff, X-Frame-Options, Strict-Transport-Security…) | ______ | ______ |
| ST-27 | A05 | CORS policy | Call the API from an unlisted origin (e.g. a local HTML file / other port) | Blocked by CORS | ______ | ______ |
| ST-28 | A05 | Error information leakage | Send malformed JSON / an invalid ObjectId | Generic error plus requestId; no stack trace / DB error | ______ | ______ |
| ST-29 | A05 | Secrets not in the frontend | Search the built `client/dist` for keys | No backend secrets (JWT secret, DB URI, Cloudinary secret) | ______ | ______ |
| ST-30 | A06 Vulnerable components | Dependency audit | `npm audit` in `server/` and `client/` | No high / critical vulnerabilities | ______ | ______ |
| ST-31 | A08 Data integrity | Medical record tampering | Edit a medical record directly in the DB, then view it in the app | Hash mismatch detected / flagged | ______ | ______ |
| ST-32 | A09 Logging | Audit trail | Admin suspends a user | Audit log entry with actor, action, target and time | ______ | ______ |
| ST-33 | A09 | Sensitive data not logged | Check the server logs after login | Passwords / tokens not printed | ______ | ______ |
| ST-34 | Static analysis | Security lint | `npm run lint` (eslint-plugin-security) | No security warnings | ______ | ______ |
| ST-35 | Automated scan (optional) | OWASP ZAP baseline | Run a ZAP baseline scan against the local app | No high-risk alerts; medium / low alerts recorded | ______ | ______ |

> 📷 **SCREENSHOT — Figure 5.66: Unauthorized page when an Owner opens an Admin URL (ST-10)**

> 📷 **SCREENSHOT — Figure 5.67: Postman 403 Forbidden for wrong role (ST-11)**

> 📷 **SCREENSHOT — Figure 5.68: Postman 401 for missing / tampered token (ST-07)**

> 📷 **SCREENSHOT — Figure 5.69: Postman 429 Too Many Requests (ST-04)**

> 📷 **SCREENSHOT — Figure 5.70: NoSQL injection attempt rejected (ST-18)**

> 📷 **SCREENSHOT — Figure 5.71: XSS payload shown as plain text (ST-20)**

> 📷 **SCREENSHOT — Figure 5.72: Rejected file upload message (ST-22 / ST-24)**

> 📷 **SCREENSHOT — Figure 5.73: Helmet security headers in DevTools (ST-26)**

> 📷 **SCREENSHOT — Figure 5.74: bcrypt password hash in MongoDB Compass (ST-01)**

> 📷 **SCREENSHOT — Figure 5.75: Session storage cleared after logout (ST-06)**

> 📷 **SCREENSHOT — Figure 5.76: npm audit result (ST-30)**

> 📷 **SCREENSHOT — Figure 5.77: OWASP ZAP scan summary (ST-35, optional)**

**Table 5.16 — Security testing summary**

| OWASP Category | Test IDs | Cases | Passed | Failed |
|---|---|---|---|---|
| A01 Broken Access Control | ST-09 – ST-17 | 9 | ___ | ___ |
| A03 Injection / XSS | ST-18 – ST-21 | 4 | ___ | ___ |
| A04 Insecure Design (uploads) | ST-22 – ST-25 | 4 | ___ | ___ |
| A05 Security Misconfiguration | ST-26 – ST-29 | 4 | ___ | ___ |
| A06 Vulnerable Components | ST-30 | 1 | ___ | ___ |
| A07 Authentication Failures | ST-01 – ST-08 | 8 | ___ | ___ |
| A08 / A09 Integrity and Logging | ST-31 – ST-33 | 3 | ___ | ___ |
| Static / automated scans | ST-34 – ST-35 | 2 | ___ | ___ |
| **Total** | | **35** | ___ | ___ |

---

## 5.8 Performance Testing

### 5.8.1 Objective
To measure how fast VetLink-Hub responds for end users, and how the backend API behaves under many users at once. Speed matters most for the emergency features, where delay can affect an animal's welfare.

### 5.8.2 Method
1. **Frontend performance:** Google Lighthouse (mobile and desktop) on key pages; Core Web Vitals (FCP, LCP, TBT, CLS).
2. **Network analysis:** Chrome DevTools Network tab for load time, transfer size and number of requests.
3. **API response time:** Postman for single requests; Artillery, k6 or autocannon for load tests with 10, 50 and 100 virtual users over 60 seconds.
4. **Build analysis:** Vite production build output (bundle sizes); routes are lazy-loaded.
5. **Database:** check the indexes with `npm run verify-db-indexes`, and use `explain()` on the geospatial nearby-clinic query.

Example Artillery script (`load-test.yml`):
```yaml
config:
  target: "http://localhost:5000"
  phases:
    - duration: 60
      arrivalRate: 10   # repeat with 50 and 100
# Note: /api/v1/triage/assess has its own limit (10 per 15 min); raise it with environment variables for load tests
scenarios:
  - flow:
      - get:
          url: "/api/v1/health"
      - post:
          url: "/api/v1/triage/assess"
          json: { }                       # sample answers
```
Note: rate limits apply to all `/api` routes (300 requests per 15 minutes). Either raise the limit with the `*_MAX` environment variables during load tests or test from several IP addresses, and say so in the report.

### 5.8.3 Frontend Performance Test Cases

**Table 5.17 — Lighthouse scores**

| Test ID | Page | Device | Performance | Accessibility | Best Practices | SEO | FCP (s) | LCP (s) | TBT (ms) | CLS |
|---|---|---|---|---|---|---|---|---|---|---|
| PT-01 | Login (P1) | Desktop | | | | | | | | |
| PT-02 | Login (P1) | Mobile | | | | | | | | |
| PT-03 | Public Triage (P5) | Mobile | | | | | | | | |
| PT-04 | Owner Dashboard (O1) | Desktop | | | | | | | | |
| PT-05 | Owner Dashboard (O1) | Mobile | | | | | | | | |
| PT-06 | Pet Passport (O5) | Desktop | | | | | | | | |
| PT-07 | Nearby Clinics map (O20) | Mobile | | | | | | | | |
| PT-08 | Marketplace (O27) | Desktop | | | | | | | | |
| PT-09 | Vet Medical Ledger (V6) | Desktop | | | | | | | | |
| PT-10 | Admin Analytics (A27) | Desktop | | | | | | | | |

**Targets (Google Core Web Vitals "good" thresholds):** LCP ≤ 2.5s, CLS ≤ 0.1, TBT ≤ 200ms, Performance score ≥ 80.

> 📷 **SCREENSHOT — Figure 5.78: Lighthouse report — Owner Dashboard (desktop)**

> 📷 **SCREENSHOT — Figure 5.79: Lighthouse report — Public Triage (mobile)**

> 📷 **SCREENSHOT — Figure 5.80: Chrome DevTools Network waterfall (page load)**

> 📷 **SCREENSHOT — Figure 5.81: Vite production build output (bundle sizes)**

### 5.8.4 API Response Time Test Cases (single user)

**Table 5.18 — API response times** (average of 10 requests)

| Test ID | Endpoint | Method | Purpose | Target | Avg (ms) | Status |
|---|---|---|---|---|---|---|
| PT-11 | `/api/v1/health` | GET | Baseline | < 100 ms | ___ | ___ |
| PT-12 | `/api/v1/auth/login` | POST | Login (bcrypt) | < 500 ms | ___ | ___ |
| PT-13 | `/api/v1/pets` | GET | Owner pet list | < 300 ms | ___ | ___ |
| PT-14 | `/api/v1/triage/assess` | POST | Triage engine | < 500 ms | ___ | ___ |
| PT-15 | `/api/v1/clinics/nearby` | GET | Geospatial search | < 800 ms | ___ | ___ |
| PT-16 | `/api/v1/clinic-matching/...` | GET/POST | Emergency clinic matching | < 1000 ms | ___ | ___ |
| PT-17 | `/api/v1/clinics/:id/availability` | GET | Slot generation | < 1000 ms | ___ | ___ |
| PT-18 | `/api/v1/pets/:id/prescriptions` (conflict check) | POST | Conflict detector | < 800 ms | ___ | ___ |
| PT-19 | Admin analytics (30 days) | GET | Aggregation | < 2000 ms | ___ | ___ |
| PT-20 | Report generation (CSV) | POST | Report | < 3000 ms | ___ | ___ |
| PT-21 | Pet photo upload (2 MB) | POST | Cloudinary upload | < 5000 ms | ___ | ___ |
| PT-22 | Real-time notification delivery | Socket | Event to client | < 1000 ms | ___ | ___ |

### 5.8.5 Load Testing

**Table 5.19 — Load test results**

| Test ID | Endpoint | Concurrent users | Duration | Total requests | Avg (ms) | p95 (ms) | Req/s | Error % |
|---|---|---|---|---|---|---|---|---|
| LT-01 | Health / login mix | 10 | 60s | | | | | |
| LT-02 | Health / login mix | 50 | 60s | | | | | |
| LT-03 | Health / login mix | 100 | 60s | | | | | |
| LT-04 | Nearby clinics | 10 | 60s | | | | | |
| LT-05 | Nearby clinics | 50 | 60s | | | | | |
| LT-06 | Nearby clinics | 100 | 60s | | | | | |
| LT-07 | Public triage | 50 | 60s | | | | | |

**Acceptance criteria:** error rate below 1%, and p95 below 1 second at 50 users.

> 📷 **SCREENSHOT — Figure 5.82: Load test terminal summary (Artillery / k6)**

> 📷 **SCREENSHOT — Figure 5.83: Response time vs number of concurrent users (line chart)**
> *Create:* in Excel from Table 5.19.

> 📷 **SCREENSHOT — Figure 5.84: MongoDB explain() showing the geospatial index used**

### 5.8.6 Performance Findings
Discuss: which pages or endpoints were slowest and why (for example map tiles, bcrypt cost, Cloudinary upload, cold start of hosted services); how lazy loading, database indexes and caching (`ttlCache`) helped; and any optimisation made after testing.

---

## 5.9 User Acceptance Testing (UAT)

**Table 5.20 — UAT scenarios**

| UAT ID | Role | Scenario | Tester | Accepted (Y/N) | Comments |
|---|---|---|---|---|---|
| UAT-01 | Pet Owner | Register, add pet, check vaccinations, book appointment | ______ | ___ | ______ |
| UAT-02 | Pet Owner | Emergency: triage → clinic match → route | ______ | ___ | ______ |
| UAT-03 | Pet Owner | Book a service and adopt a pet | ______ | ___ | ______ |
| UAT-04 | Veterinarian | Verify account, register clinic, manage appointment, add medical record / prescription | ______ | ___ | ______ |
| UAT-05 | Service Provider | Create listing, manage bookings, adoption applications, reviews | ______ | ___ | ______ |
| UAT-06 | Administrator | Verifications, user management, rules, analytics, reports | ______ | ___ | ______ |

> 📷 **SCREENSHOT — Figure 5.85: UAT feedback form / signed sheet (optional)**

---

## 5.10 Overall Test Summary

**Table 5.21 — Overall testing summary**

| Testing Type | Test IDs | Total Cases | Passed | Failed | Pass % |
|---|---|---|---|---|---|
| Functional Testing | FT-01 – FT-121 | 121 | ___ | ___ | ___ |
| Usability Tasks | UT-01 – UT-13 | 13 | ___ | ___ | ___ |
| UI Checks | UI-01 – UI-15 | 15 | ___ | ___ | ___ |
| Browser Compatibility | BC-01 – BC-14 (× 5 browsers) | 70 | ___ | ___ | ___ |
| Responsiveness | RS-01 – RS-16 (× 5 sizes) and CR-01 – CR-10 | 90 | ___ | ___ | ___ |
| Integration | IT-01 – IT-30 | 30 | ___ | ___ | ___ |
| Security | ST-01 – ST-35 | 35 | ___ | ___ | ___ |
| Performance | PT-01 – PT-22, LT-01 – LT-07 | 29 | ___ | ___ | ___ |
| UAT | UAT-01 – UAT-06 | 6 | ___ | ___ | ___ |
| Automated backend tests | 42 files | ___ | ___ | ___ | ___ |
| **Total (manual)** | | **409** | ___ | ___ | ___ |

> 📷 **SCREENSHOT — Figure 5.86: Pass / fail summary by testing type (bar or pie chart)**

## 5.11 Identified Issues and Corrective Actions

**Table 5.22 — Defect log**

| Defect ID | Found in test | Description | Severity (Critical / High / Medium / Low) | Fix applied | Retest result |
|---|---|---|---|---|---|
| D-01 | ______ | ______ | ______ | ______ | ______ |
| D-02 | ______ | ______ | ______ | ______ | ______ |
| D-03 | ______ | ______ | ______ | ______ | ______ |

## 5.12 Evaluation and Limitations

Write 2–3 paragraphs covering:
- **Strengths:** high functional pass rate, role-based security verified at both the UI and API levels, real-time and external-service integration working, SUS score of ___.
- **Limitations:**
  - Small usability sample (n = ___).
  - Load tests run on a local or development environment, not production hardware.
  - No professional penetration test (only basic OWASP checks).
  - The triage engine is rule-based decision support, not a clinical diagnosis. Its accuracy was not validated by a panel of vets.
  - External services (Gemini, Nominatim, Cloudinary) are third-party dependencies and may affect performance.
- **Future testing:** automated end-to-end UI tests (Playwright / Cypress) in a CI pipeline, a larger usability study, testing on production hosting, a formal penetration test, and clinical validation of the triage rules with veterinarians.

---

## References for this chapter (Harvard style)

- Brooke, J. (1996) 'SUS: A "quick and dirty" usability scale', in Jordan, P.W. et al. (eds) *Usability Evaluation in Industry*. London: Taylor & Francis, pp. 189–194.
- Nielsen, J. (1994) *Usability Engineering*. San Francisco: Morgan Kaufmann.
- OWASP Foundation (2021) *OWASP Top 10:2021*. Available at: https://owasp.org/Top10/ (Accessed: ___).
- Google (2024) *Web Vitals*. Available at: https://web.dev/articles/vitals (Accessed: ___).
- Myers, G.J., Sandler, C. and Badgett, T. (2011) *The Art of Software Testing*. 3rd edn. Hoboken, NJ: Wiley.
- Sommerville, I. (2016) *Software Engineering*. 10th edn. Harlow: Pearson.
- ISO/IEC 25010 (2011) *Systems and software Quality Requirements and Evaluation (SQuaRE) — System and software quality models*.

---

## Appendix — Complete List of Figures (Chapter 5)

| Figure | Title | Section |
|---|---|---|
| 5.1 | Registration page with role selection | 5.3 |
| 5.2 | Login validation error | 5.3 |
| 5.3 | Owner Dashboard after login | 5.3 |
| 5.4 | Add Pet form | 5.3 |
| 5.5 | Pet Passport page | 5.3 |
| 5.6 | Pet Health Roadmap timeline | 5.3 |
| 5.7 | Public triage questionnaire | 5.3 |
| 5.8 | Triage result: Critical risk | 5.3 |
| 5.9 | Triage result: Low risk | 5.3 |
| 5.10 | Emergency clinic matches with scores | 5.3 |
| 5.11 | Emergency route map | 5.3 |
| 5.12 | Nearby Clinics map | 5.3 |
| 5.13 | Clinic profile page | 5.3 |
| 5.14 | Book Appointment: available slots | 5.3 |
| 5.15 | Appointment summary before confirming | 5.3 |
| 5.16 | My Appointments list | 5.3 |
| 5.17 | Veterinarian Dashboard | 5.3 |
| 5.18 | Patient Medical Ledger | 5.3 |
| 5.19 | Create Medical Record form | 5.3 |
| 5.20 | Medical record amendment history | 5.3 |
| 5.21 | Prescription conflict alert | 5.3 |
| 5.22 | Add Vaccination form | 5.3 |
| 5.23 | Provider Dashboard | 5.3 |
| 5.24 | Create Service Listing form | 5.3 |
| 5.25 | Owner Service Marketplace | 5.3 |
| 5.26 | Service booking timeline | 5.3 |
| 5.27 | Adoption marketplace | 5.3 |
| 5.28 | Adoption application review | 5.3 |
| 5.29 | Review and provider response | 5.3 |
| 5.30 | Admin Dashboard | 5.3 |
| 5.31 | Vet verification review | 5.3 |
| 5.32 | User management: suspend | 5.3 |
| 5.33 | Suspended-account screen | 5.3 |
| 5.34 | Triage rule version history | 5.3 |
| 5.35 | Admin analytics charts | 5.3 |
| 5.36 | CSV report in Excel | 5.3 |
| 5.37 | Audit logs list | 5.3 |
| 5.38 | Notification dropdown | 5.3 |
| 5.39 | MyPetBot chatbot | 5.3 |
| 5.40 | Usability task success / time chart | 5.4 |
| 5.41 | SUS score chart | 5.4 |
| 5.42 | SUS Google Form / responses | 5.4 |
| 5.43 | Light vs dark theme | 5.4 |
| 5.44 | Inline form validation | 5.4 |
| 5.45 | Empty state and loading skeleton | 5.4 |
| 5.46 | Lighthouse Accessibility score | 5.4 |
| 5.47 | 404 / Unauthorized page | 5.4 |
| 5.48 | Cross-browser comparison | 5.5 |
| 5.49 | Safari on iPhone | 5.5 |
| 5.50 | Dashboard at mobile / tablet / desktop | 5.5 |
| 5.51 | Mobile navigation menu | 5.5 |
| 5.52 | Map on mobile | 5.5 |
| 5.53 | Triage result on mobile | 5.5 |
| 5.54 | Admin table on mobile | 5.5 |
| 5.55 | DevTools Device Mode | 5.5 |
| 5.56 | System integration diagram | 5.6 |
| 5.57 | Real-time notification in two browsers | 5.6 |
| 5.58 | Email notification received | 5.6 |
| 5.59 | Cloudinary media library | 5.6 |
| 5.60 | MongoDB Compass documents | 5.6 |
| 5.61 | Postman request / response | 5.6 |
| 5.62 | WebSocket frames in DevTools | 5.6 |
| 5.63 | Backend test run output | 5.6 |
| 5.64 | Code coverage report | 5.6 |
| 5.65 | Frontend test run output | 5.6 |
| 5.66 | Unauthorized page (wrong role) | 5.7 |
| 5.67 | 403 Forbidden in Postman | 5.7 |
| 5.68 | 401 Unauthorized in Postman | 5.7 |
| 5.69 | 429 Too Many Requests | 5.7 |
| 5.70 | NoSQL injection rejected | 5.7 |
| 5.71 | XSS rendered as text | 5.7 |
| 5.72 | Rejected file upload | 5.7 |
| 5.73 | Helmet security headers | 5.7 |
| 5.74 | bcrypt hash in database | 5.7 |
| 5.75 | Session storage cleared | 5.7 |
| 5.76 | npm audit result | 5.7 |
| 5.77 | OWASP ZAP summary (optional) | 5.7 |
| 5.78 | Lighthouse: Owner Dashboard | 5.8 |
| 5.79 | Lighthouse: Public Triage (mobile) | 5.8 |
| 5.80 | Network waterfall | 5.8 |
| 5.81 | Vite build bundle sizes | 5.8 |
| 5.82 | Load test summary | 5.8 |
| 5.83 | Response time vs users chart | 5.8 |
| 5.84 | MongoDB explain() with index | 5.8 |
| 5.85 | UAT feedback form | 5.9 |
| 5.86 | Pass / fail summary chart | 5.10 |

## Appendix — Complete List of Tables (Chapter 5)

| Table | Title |
|---|---|
| 5.1 | Test environment specification |
| 5.2 | Testing tools and purpose |
| 5.3 | Functional testing summary by module |
| 5.4 | Usability participant profile |
| 5.5 | SUS results |
| 5.6 | Nielsen heuristic evaluation |
| 5.7 | Usability issues and improvements |
| 5.8 | Browser compatibility matrix |
| 5.9 | Screen sizes tested |
| 5.10 | Responsiveness matrix per page |
| 5.11 | Responsive behaviour test cases |
| 5.12 | Automated test results |
| 5.13 | Code coverage vs thresholds |
| 5.14 | Security controls implemented |
| 5.15 | Rate-limit configuration |
| 5.16 | Security testing summary |
| 5.17 | Lighthouse scores |
| 5.18 | API response times |
| 5.19 | Load test results |
| 5.20 | UAT scenarios |
| 5.21 | Overall testing summary |
| 5.22 | Defect log |
