<div align="center">

**Language / Język:** [**English**](#seatsync--event-ticket-booking-system) · [**Polski**](#seatsync--system-rezerwacji-biletów)

</div>

---

# SeatSync — Event Ticket Booking System

SeatSync is a full-stack web application for booking event tickets (cinema screenings, concerts, stand-up comedy, and theater performances) with an interactive hall seat map. Users can browse the repertoire, filter and search events, select regular or VIP seats on a dynamic hall grid, preview live ticket pricing, create an account, and confirm reservations stored under **My Tickets**.

The system combines a **React 19** single-page application styled with **custom CSS3** (no Tailwind CSS or external UI component libraries) and a **Node.js / Express 5** microservice backend fronted by an **API Gateway**. The entire stack runs with a single **Docker Compose** command and is verified automatically through **GitHub Actions CI**.

## Table of Contents

1. [Key Features](#key-features)
2. [Tech Stack](#tech-stack)
3. [System Architecture](#system-architecture)
4. [Repository Structure](#repository-structure)
5. [Getting Started](#getting-started)
6. [Environment Variables](#environment-variables)
7. [Booking Flow Step by Step](#booking-flow-step-by-step)
8. [Frontend Architecture](#frontend-architecture)
9. [Backend & REST API](#backend--rest-api)
10. [Data Model](#data-model)
11. [Testing & CI](#testing--ci)
12. [Containerization (Docker)](#containerization-docker)
13. [Design Decisions & Known Limitations](#design-decisions--known-limitations)

## Key Features

- **Event Repertoire & Filtering:** Browse events with instant client-side category filtering (*All*, *Movies*, *Concerts*, *Stand-up*, *Theater*) and keyword search across event titles, categories, and venues.
- **Interactive Hall Seat Map:** Dynamic grid generated from hall dimensions (`rows` × `cols`) with clear visual states for free, selected, occupied (`disabled`), and VIP seats, automatic center-aisle spacing, and horizontal scrolling on mobile viewports.
- **Live Booking Summary & Pricing:** Real-time breakdown of selected seats, per-seat pricing, total amount, and ticket type switching between **Normal** and **Student (−30%)**.
- **5-Minute Selection Timer:** Selecting the first seat starts a 5-minute client-side countdown (`05:00`); when it expires, the selection is cleared automatically and an informational banner is displayed.
- **JWT Authentication & Session Persistence:** Account registration (`bcryptjs` password hashing), login, token persistence in `localStorage`, automatic session verification via `/api/auth/me`, and logout cleanup.
- **Seamless Guest-to-Authenticated Flow:** Guests can freely explore halls, pick seats, and compare ticket prices without logging in; clicking the sign-in link takes them to `/login` and redirects right back to the same event hall after login or registration with their selected seats preserved in Redux.
- **Protected User Tickets View:** Authenticated `/bookings` route displaying confirmed reservations with ticket code (`SS-XXXXXX`), event details, buyer name and email, seat list, ticket type, and total price.
- **Server-Side Validation & Conflict Handling (`409`):** Seat coordinates and final prices are validated and calculated strictly on the server. If another user books a seat first, the API returns `409 Conflict`, and the UI automatically refreshes the hall map and removes conflicting seats from the current selection.
- **Error & 404 Handling:** Dedicated 404 page, accessible inline form alerts (`role="alert"`), expired-session handling (`401`), and gateway error responses (`503`) when a downstream service is unreachable.

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, React Router 7 (`react-router-dom`), Redux Toolkit (`@reduxjs/toolkit`), React Redux, Vite 8 |
| **Styling** | Custom CSS3 (`frontend/src/index.css`) — CSS Custom Properties (`:root` variables), CSS Grid, Flexbox, responsive `@media` queries (no Tailwind CSS or UI component libraries) |
| **Backend** | Node.js 22 (ES Modules), Express 5, `http-proxy-middleware`, `jsonwebtoken` (JWT), `bcryptjs`, `cors` |
| **Testing** | Vitest 5, React Testing Library (`@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`), Supertest, `jsdom` |
| **Code Quality & Tooling** | `oxlint` (React & JavaScript linter), `concurrently` (multi-service local runner) |
| **Infrastructure & CI/CD** | Docker (multi-stage builds), Docker Compose (health checks & named volumes), Nginx (SPA serving & `/api/` reverse proxy), GitHub Actions |

## System Architecture

<p align="center">
  <img src="docs/architecture-diagram.png" alt="SeatSync System Architecture Diagram (GitDiagram)" width="840" />
</p>

<p align="center">
  <sub>Architecture diagram generated from the repository via <a href="https://gitdiagram.com/hue-alt/seatsync">gitdiagram.com/hue-alt/seatsync</a></sub>
</p>

The project is split into an independent SPA frontend and four single-responsibility backend services communicating over HTTP:

- **Browser App (`frontend/`):** React 19 application mounted in `main.jsx` and `App.jsx`, backed by a centralized Redux store (`store.js`) with three domain slices (`eventsSlice.js`, `authSlice.js`, `bookingSlice.js`). In production containers, static assets are served by **Nginx**, which handles client-side route fallback (`try_files`) and proxies `/api/*` requests to `api-gateway:8080`.
- **`api-gateway` (port `8080`):** Single entry point for all `/api/*` traffic. Routes `/api/auth` to `auth-service`, `GET /api/events` to `events-service` (blocking non-`GET` methods externally with `405 Method Not Allowed`), and `/api/bookings` to `booking-service`, stripping the `/api` prefix. Also exposes an aggregated `/api/health` endpoint measuring per-service latency.
- **`auth-service` (port `3004`):** Manages user registration, credential verification with `bcryptjs`, 2-hour JWT issuance, and token inspection (`/auth/me`).
- **`events-service` (port `3001`):** Stores the event catalog, hall layouts, pricing parameters, and occupied seat lists. Exposes read endpoints for events and an internal `POST /events/:id/reserve-seats` endpoint used by `booking-service`.
- **`booking-service` (port `3002`):** Authenticates JWT tokens, validates seat coordinates against hall dimensions fetched from `events-service`, computes authoritative ticket prices on the server, reserves seats in `events-service`, and persists confirmed bookings.

Services share neither code nor data files; `auth-service` and `booking-service` only share the `JWT_SECRET` environment variable to sign and verify tokens.

## Repository Structure

```text
SeatSync/
├── .github/workflows/ci.yml       # GitHub Actions CI: frontend checks + booking-service API tests
├── docker-compose.yml             # 5-container orchestration with health checks and named volumes
├── docs/
│   └── architecture-diagram.png   # Project architecture diagram (from gitdiagram.com)
├── package.json                   # Root dev scripts (`npm run dev`, `npm run dev:services`)
├── frontend/
│   ├── Dockerfile                 # Multi-stage build: Node 22 (Vite build) -> Nginx Alpine
│   ├── nginx.conf                 # SPA fallback (`try_files`) + `/api/` reverse proxy to api-gateway
│   ├── vite.config.js             # Dev `/api` proxy -> localhost:8080 + Vitest jsdom setup
│   ├── .oxlintrc.json             # oxlint configuration (React & oxc rules)
│   └── src/
│       ├── main.jsx               # React root + Redux Provider
│       ├── App.jsx                # BrowserRouter, route definitions, session bootstrap
│       ├── index.css              # Custom CSS3 design tokens, Grid/Flexbox layouts, responsive rules
│       ├── components/            # Navbar, Footer, EventCard, SeatGrid, Seat, BookingSummary,
│       │                          # ReservationTimer, NotificationBanner, ProtectedRoute (+ tests)
│       ├── pages/                 # HomePage, EventBookingPage, AuthPage, MyBookingsPage, NotFoundPage
│       ├── store/                 # store.js + slices/ (authSlice, eventsSlice, bookingSlice + tests)
│       └── utils/                 # pricing.js + pricing.test.js
└── services/
    ├── api-gateway/               # Express reverse proxy + aggregated `/api/health`
    ├── auth-service/              # Registration, login, `/auth/me`, `data/users.json`
    ├── events-service/            # Event catalog & seat occupancy, `data/events.json`
    └── booking-service/           # Authenticated bookings, `data/bookings.json`, `booking.test.js`
```

## Getting Started

### Option 1: Docker Compose (Recommended)

Requires **Docker** with **Docker Compose**.

```bash
git clone https://github.com/hue-alt/SeatSync.git
cd SeatSync
docker compose up --build
```

Once all container health checks pass:

- **Web Application:** <http://localhost:5173>
- **API Gateway Health Check:** <http://localhost:8080/api/health>

To stop the containers, press `Ctrl+C` or run `docker compose down`. To also reset persisted volumes (registered users, bookings, and newly occupied seats), run:

```bash
docker compose down -v
```

### Option 2: Local Development

Requires **Node.js 22** and **npm**.

```bash
git clone https://github.com/hue-alt/SeatSync.git
cd SeatSync

# Install dependencies in root, each microservice, and frontend
npm install
npm --prefix services/auth-service install
npm --prefix services/events-service install
npm --prefix services/booking-service install
npm --prefix services/api-gateway install
npm --prefix frontend install

# Start all 4 backend services + Vite dev server concurrently
npm run dev
```

Open <http://localhost:5173>. The Vite development server proxies `/api` requests to `http://localhost:8080`.

| Component | Default Local Port |
| --- | --- |
| `frontend` (Vite dev server) | `5173` |
| `api-gateway` | `8080` |
| `events-service` | `3001` |
| `booking-service` | `3002` |
| `auth-service` | `3004` |

To start only the backend services without Vite: `npm run dev:services`.

> **Note:** During local runs outside Docker, services read and write JSON files directly under `services/*/data/*.json`. To restore the clean initial dataset after local testing, run `git checkout -- services/*/data`.

## Environment Variables

All variables provide sensible defaults, so the project runs out of the box without a `.env` file.

| Variable | Used By | Default | Description |
| --- | --- | --- | --- |
| `JWT_SECRET` | `auth-service`, `booking-service` | `dev-secret` | Shared secret for signing and verifying JWT tokens. Must match in both services. **Change outside development.** |
| `PORT` | all backend services | service-specific | HTTP listening port (`8080`, `3004`, `3001`, `3002`). |
| `AUTH_SERVICE_URL` | `api-gateway` | `http://localhost:3004` | Target URL of `auth-service`. |
| `EVENTS_SERVICE_URL` | `api-gateway`, `booking-service` | `http://localhost:3001` | Target URL of `events-service`. |
| `BOOKING_SERVICE_URL` | `api-gateway` | `http://localhost:3002` | Target URL of `booking-service`. |
| `GATEWAY_PORT` | `docker-compose.yml` | `8080` | Host port mapped to `api-gateway` (`8080`). |
| `FRONTEND_PORT` | `docker-compose.yml` | `5173` | Host port mapped to the frontend Nginx container (`80`). |

Example with a custom JWT secret:

```bash
JWT_SECRET=my-custom-secret docker compose up --build
```

## Booking Flow Step by Step

1. **Browsing the Repertoire:** `HomePage` dispatches `fetchEvents()` (`GET /api/events`) and filters items on the client by selected category and search query.
2. **Loading the Hall:** Navigating to `/events/:id` mounts `EventBookingPage`, resets selection state if the active event changed, fetches `GET /api/events/:id`, and renders `SeatGrid` from `rows`, `cols`, `vipRows`, and `occupiedSeats`. Occupied seats are rendered as `disabled` buttons.
3. **Selecting Seats:** Clicking a free seat dispatches `toggleSeat(seatId)`. Selecting the first seat sets `lockExpiresAt` (`Date.now() + 5 minutes`) and mounts `ReservationTimer`. If the countdown reaches `00:00`, the selection is cleared and an error notification banner appears.
4. **Live Summary & Guest Handling:** `BookingSummary` recalculates individual seat prices and the total whenever seats or ticket type (`normal` / `student`) change.
   - **Guest user:** Does not see editable buyer form fields (preventing lost input); instead, sees a sign-in link carrying `state={{ from: location }}`. After signing in or registering on `/login`, `AuthPage` redirects back to `/events/:id` with the chosen seats intact in Redux.
   - **Authenticated user:** Sees the buyer form prefilled with their account name and email (editable for the ticket holder) and a terms checkbox. Client-side validation checks for non-empty values, valid email syntax, and accepted terms before sending any network request.
5. **Server-Side Processing (`POST /api/bookings` in `booking-service`):**
   1. Verifies the `Authorization: Bearer <token>` JWT (`401` if missing or invalid).
   2. Validates request payload: non-empty `seats` array, valid `ticketType` (`normal` or `student`), valid seat string syntax (`RowNumber`), and valid buyer email format (`400` on invalid input).
   3. Fetches current event data from `events-service` (`404` if not found, `502`/`503` if unavailable).
   4. Verifies every seat coordinate exists within `event.rows` and `1..event.cols` (`400` if out of bounds).
   5. **Calculates the total price on the server** — client-side prices are never sent or trusted.
   6. Calls `POST /events/:id/reserve-seats` on `events-service`. If any requested seat is already in `occupiedSeats`, `events-service` returns `409 Conflict` with the `conflicts` list, which `booking-service` forwards to the client.
   7. Generates a ticket code (`SS-XXXXXX`), saves the booking to `data/bookings.json`, and responds with `201 Created`.
6. **UI Feedback:**
   - **`201 Created`:** Clears selected seats, resets ticket type to `normal`, displays a confirmation banner with the ticket code, and redirects to `/bookings`.
   - **`401 Unauthorized`:** Logs out the expired session and redirects to `/login` preserving the return location.
   - **`409 Conflict`:** Displays a conflict notification, re-fetches `/api/events/:id` to refresh the hall map, and strips newly occupied seats from the user's selection.

### Pricing Rules

```text
seatPrice  = round_2( (basePrice + (isVipRow ? vipSurcharge : 0)) * (ticketType === 'student' ? 0.7 : 1.0) )
totalPrice = round_2( sum(seatPrice for each selected seat) )
```

Example for *Diuna: Część Druga (IMAX)* (`basePrice = 42`, `vipSurcharge = 18`, `vipRows = ["D"]`) with a **Student (−30%)** ticket for seats `A1` (regular) and `D1` (VIP):
`42 × 0.7 + (42 + 18) × 0.7 = 29.40 + 42.00 = 71.40 PLN`.

## Frontend Architecture

### Client Routes

| Path | Page Component | Access |
| --- | --- | --- |
| `/` | `HomePage` — repertoire grid, category filter buttons, search bar | Public |
| `/events/:id` | `EventBookingPage` — interactive hall seat grid and booking summary | Public (confirming a booking requires authentication) |
| `/login` | `AuthPage` — login and registration panels with return redirect | Public |
| `/bookings` | `MyBookingsPage` — confirmed user tickets list | Protected (`ProtectedRoute` -> redirects to `/login`) |
| `*` | `NotFoundPage` — 404 fallback with link back to repertoire | Public |

### State Management (Redux Toolkit)

| Slice | Responsibilities |
| --- | --- |
| `auth` (`authSlice.js`) | Stores `user`, `token`, `status`, and `error`. Thunks: `loginUser`, `registerUser`, `fetchCurrentUser`; reducer: `logout`. Synchronizes `seatsync_token` and `seatsync_current_user` with `localStorage` and re-validates the session on app startup in `App.jsx`. |
| `events` (`eventsSlice.js`) | Stores `items`, `selectedCategory`, `searchQuery`, `status`, and `error`. Thunk: `fetchEvents`. |
| `booking` (`bookingSlice.js`) | Stores `activeEventId`, `selectedSeats`, `ticketType`, `lockExpiresAt`, `submitStatus`, and `notification`. Thunk: `submitBooking`; reducers: `selectEventForBooking`, `toggleSeat`, `removeOccupiedSeats`, `setTicketType`, `clearSelection`, `showNotification`, `clearNotification`. |

### UI Components & Styling

- **Components:** `Navbar` (live selected-seats counter `Koszyk (N)` and auth controls), `EventCard`, `SeatGrid` & `Seat` (dynamic column count passed via the `--cols` CSS custom property, automatic center aisle, disabled occupied seats), `BookingSummary` (live price breakdown + keyed `BuyerForm`), `ReservationTimer`, `NotificationBanner`, `ProtectedRoute`, `Footer`.
- **Styling (`frontend/src/index.css`):** Written entirely in **vanilla CSS3** without Tailwind CSS or third-party CSS frameworks. Uses `:root` design tokens (brand palette, surface/border colors, seat state colors, VIP accents), CSS Grid for the 3-column header, event card grid, 2-column booking layout, and dynamic hall rows (`grid-template-columns: 110px repeat(var(--cols, 6), auto)`), Flexbox for controls and cards, horizontal scroll wrapping (`.seats-scroll`) for wide concert halls, and a responsive breakpoint at `@media (max-width: 900px)`.

## Backend & REST API

All public endpoints are accessed through `api-gateway` (`http://localhost:8080`). The gateway strips the `/api` prefix before forwarding requests to downstream services (e.g. `/api/auth/login` -> `auth-service` `/auth/login`).

### System Health

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Aggregated health report probing `auth-service`, `events-service`, and `booking-service` with a 2 s timeout. Returns per-service `up`/`down` status, `responseTimeMs`, and overall `status` (`ok` or `degraded`). |

Each microservice also exposes its own internal `GET /health` endpoint used by Docker health checks.

### Authentication (`auth-service`)

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Body: `{ name, email, password }` (`password` min. 6 chars). Normalizes email to lowercase, hashes password with `bcryptjs` (cost 10), and returns `201` with `{ token, user }`. Returns `400` on invalid input or `409` if email exists. |
| `POST` | `/api/auth/login` | Body: `{ email, password }`. Returns `200` with `{ token, user }` (2-hour JWT) or `401` on invalid credentials. |
| `GET` | `/api/auth/me` | Header: `Authorization: Bearer <token>`. Verifies JWT and returns `200` with `{ user }` or `401`. |

### Events (`events-service`)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/events` | Returns all events. Supports optional query parameters `category` (e.g. `Kino`, `Koncert`, `Stand-up`, `Teatr`) and `q` (search phrase). |
| `GET` | `/api/events/:id` | Returns a single event object or `404`. |

Internal seat reservation (`POST /events/:id/reserve-seats`) is invoked exclusively by `booking-service` over the internal network. `api-gateway` restricts `/api/events` to `GET` requests only (returning `405 Method Not Allowed` for other HTTP methods), preventing unauthenticated external callers from reserving seats directly.

### Bookings (`booking-service`)

Both endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/bookings` | Returns all confirmed bookings belonging to the authenticated user (`userId` from JWT). |
| `POST` | `/api/bookings` | Body: `{ eventId, seats, ticketType, customerName?, customerEmail? }` (`ticketType`: `'normal'` \| `'student'`). Validates seats, computes server-side total price, reserves seats in `events-service`, and returns `201` with `{ message, booking }`. |

Error responses for `POST /api/bookings`: `400` (empty/invalid seat coordinates, invalid ticket type, or malformed email), `401` (missing or expired token), `404` (event not found), `409` (seat already occupied, includes `conflicts` array), `502` / `503` (`events-service` error or unreachable).

Example `curl` flow:

```bash
# 1. Register a user
curl -X POST http://localhost:8080/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Jan Kowalski","email":"jan@example.com","password":"secret123"}'

# 2. Create a booking (replace $TOKEN with the token returned above)
curl -X POST http://localhost:8080/api/bookings \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"eventId":"cinema-dune","seats":["A1","D1"],"ticketType":"student"}'
```

## Data Model

**Event** (`services/events-service/data/events.json`):

```json
{
  "id": "cinema-dune",
  "title": "Diuna: Część Druga (IMAX)",
  "category": "Kino",
  "date": "2026-11-28T19:30:00",
  "venue": "Sala IMAX #1",
  "basePrice": 42,
  "vipSurcharge": 18,
  "rows": ["A", "B", "C", "D"],
  "cols": 6,
  "vipRows": ["D"],
  "occupiedSeats": ["C3", "D4"]
}
```

Seat identifiers combine the row letter(s) and column number (e.g. `A1`, `D4`). Six events are seeded by default across four categories: `cinema-dune` (*Kino*), `concert-linkin-park` (*Koncert*), `standup-kowalski` (*Stand-up*), `theater-wielki` (*Teatr*), `cinema-interstellar` (*Kino*), and `concert-taco` (*Koncert*).

**Booking** (`services/booking-service/data/bookings.json`): `id`, `code` (e.g. `SS-602683`), `userId`, `customerName`, `customerEmail`, `eventId`, `eventTitle`, `date`, `venue`, `seats`, `ticketType`, `totalPrice`, `createdAt`.

**User** (`services/auth-service/data/users.json`): `id`, `name`, `email`, `passwordHash`.

## Testing & CI

```bash
# Frontend: linting, unit/component tests, and production bundle build
cd frontend
npm run lint
npm test -- --run
npm run build

# Booking Service: REST API integration tests
cd services/booking-service
npm test -- --run
```

| Test File | Verified Behavior |
| --- | --- |
| `frontend/src/utils/pricing.test.js` | Base seat summation, VIP row surcharge, 30% student discount, empty seat list (`4` tests) |
| `frontend/src/store/slices/slices.test.js` | Seat toggling and `lockExpiresAt` timer lifecycle, selection reset on event change, `logout` state cleanup (`3` tests) |
| `frontend/src/components/SeatGrid.test.jsx` | Occupied seats render `disabled` and ignore clicks; free seats toggle into Redux store (`1` test) |
| `frontend/src/components/BookingSummary.test.jsx` | Submit button disabled with no seats selected; guest view hides buyer form/submit button and exposes `/login` link without calling `fetch`; client-side email format validation blocks invalid submissions (`3` tests) |
| `services/booking-service/booking.test.js` | `401` without `Authorization`, `400` on empty/non-string/out-of-hall seats, `201` with authoritative server-side pricing, `409` on seat conflict (`4` tests) |

GitHub Actions workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every `push` and `pull_request` targeting `main` across two parallel jobs on Node.js 22: **Frontend (Lint, Tests & Build)** and **Booking Service API Tests (Auth & Conflicts)**.

## Containerization (Docker)

- Each backend service uses a minimal `node:22-alpine` `Dockerfile` installing production-only dependencies (`npm ci --omit=dev`).
- The frontend uses a two-stage `Dockerfile`: `node:22-alpine` builds the static Vite bundle (`npm run build`), and `nginx:alpine` serves `/usr/share/nginx/html` with `nginx.conf`.
- Every container defines a Docker `healthcheck`, and `depends_on` with `condition: service_healthy` enforces deterministic startup ordering: `events-service` -> `booking-service`, then `auth-service` + `events-service` + `booking-service` -> `api-gateway` -> `frontend`.
- Only `frontend` (`5173:80`) and `api-gateway` (`8080:8080`) publish ports to the host; microservices communicate privately over the `seatsync` bridge network.
- Named volumes (`auth-data`, `events-data`, `booking-data`) persist `/app/data` across container restarts.

## Design Decisions & Known Limitations

- **JSON file storage instead of a relational database:** Persistence uses local JSON files on Docker volumes so the project stays self-contained while showcasing SPA state management, microservice routing, container orchestration, and CI testing. File I/O is synchronous and cross-service seat reservation is not wrapped in a distributed/SQL transaction; a production deployment would replace JSON files with PostgreSQL transactions.
- **Client-side 5-minute timer:** `ReservationTimer` enforces a 5-minute shopping window in the browser UX rather than holding server-side seat locks. Final seat ownership is decided atomically when `POST /api/bookings` reserves seats in `events-service`, returning `409 Conflict` to any slower concurrent request.
- **JWT stored in `localStorage`:** Chosen for straightforward Bearer-header authentication across SPA routes; a production hardening pass would migrate tokens to `HttpOnly` cookies.
- **Development secret fallback:** `JWT_SECRET` defaults to `dev-secret` for zero-config local startup and must be overridden in non-development environments.
- **Scope boundaries:** Online payments, email ticket delivery, booking cancellation UI, and an admin panel are intentionally out of scope.

---

<div align="center">

**Język / Language:** [**English**](#seatsync--event-ticket-booking-system) · [**Polski**](#seatsync--system-rezerwacji-biletów)

</div>

---

# SeatSync — System Rezerwacji Biletów

SeatSync to aplikacja webowa typu full-stack do rezerwacji biletów na wydarzenia kulturalne i rozrywkowe (seanse kinowe, koncerty, stand-up oraz spektakle teatralne) z interaktywną mapą sali. Użytkownik może przeglądać repertuar, filtrować i wyszukiwać wydarzenia, wybierać miejsca zwykłe oraz VIP na dynamicznej siatce sali, śledzić podgląd ceny na żywo, założyć konto i potwierdzić rezerwację widoczną w zakładce **Moje bilety**.

Projekt łączy aplikację SPA w **React 19** ostylowaną w **czystym CSS3** (bez Tailwind CSS i bez zewnętrznych bibliotek komponentów UI) z backendem opartym na czterech serwisach **Node.js / Express 5** spiętych przez **API Gateway**. Całe środowisko uruchamia się jedną komendą w **Docker Compose** i jest automatycznie weryfikowane w **GitHub Actions CI**.

## Spis treści

1. [Główne funkcje](#główne-funkcje)
2. [Stos technologiczny](#stos-technologiczny)
3. [Architektura systemu](#architektura-systemu)
4. [Struktura repozytorium](#struktura-repozytorium)
5. [Uruchomienie projektu](#uruchomienie-projektu)
6. [Zmienne środowiskowe](#zmienne-środowiskowe)
7. [Przepływ rezerwacji krok po kroku](#przepływ-rezerwacji-krok-po-kroku)
8. [Architektura frontendu](#architektura-frontendu)
9. [Backend i REST API](#backend-i-rest-api)
10. [Model danych](#model-danych)
11. [Testy i CI](#testy-i-ci)
12. [Konteneryzacja (Docker)](#konteneryzacja-docker)
13. [Decyzje projektowe i znane ograniczenia](#decyzje-projektowe-i-znane-ograniczenia)

## Główne funkcje

- **Repertuar z filtrowaniem i wyszukiwarką:** Przeglądanie wydarzeń z natychmiastowym filtrowaniem po kategorii (*Wszystkie*, *Filmy*, *Koncerty*, *Stand-up*, *Teatr*) oraz wyszukiwaniem tekstowym po tytule, kategorii i miejscu.
- **Interaktywna mapa sali:** Dynamiczna siatka generowana na podstawie wymiarów sali (`rows` × `cols`) z wyraźnym rozróżnieniem miejsc wolnych, wybranych, zajętych (`disabled`) oraz rzędów VIP z dopłatą, automatycznym wyśrodkowaniem alejki oraz poziomym przewijaniem na węższych ekranach mobilnych.
- **Podsumowanie i cennik na żywo:** Bieżące przeliczanie listy wybranych foteli, ceny jednostkowej każdego miejsca oraz kwoty łącznej z przełącznikiem typu biletu: **Normalny** oraz **Ulgowy (−30%)**.
- **5-minutowy licznik wyboru miejsc:** Kliknięcie pierwszego fotela uruchamia 5-minutowe odliczanie (`05:00`) po stronie przeglądarki; po upływie czasu wybrane miejsca są automatycznie czyszczone, a użytkownik otrzymuje komunikat.
- **Autoryzacja JWT i trwałość sesji:** Rejestracja konta (haszowanie haseł przez `bcryptjs`), logowanie, zapis sesji w `localStorage`, automatyczna weryfikacja tokenu przy starcie aplikacji przez `/api/auth/me` oraz czyszczenie stanu przy wylogowaniu.
- **Płynny przepływ od gościa do zalogowanego użytkownika:** Niezalogowany gość może swobodnie przeglądać sale, wybierać miejsca i porównywać ceny biletów; kliknięcie linku logowania przenosi na `/login`, a po zalogowaniu lub rejestracji aplikacja wraca bezpośrednio na tę samą salę z zachowanym wyborem foteli w Reduxie.
- **Chroniona zakładka „Moje bilety”:** Dostępna wyłącznie po zalogowaniu trasa `/bookings` prezentująca potwierdzone rezerwacje wraz z kodem biletu (`SS-XXXXXX`), datą, miejscem, danymi nabywcy (imię i nazwisko oraz e-mail), listą foteli, typem biletu i kwotą.
- **Walidacja serwerowa i obsługa konfliktów (`409`):** Współrzędne foteli oraz końcowa cena są weryfikowane i wyliczane wyłącznie po stronie serwera. Jeśli inny użytkownik zdąży zająć wybrane miejsce wcześniej, API zwraca `409 Conflict`, a aplikacja automatycznie odświeża mapę sali i usuwa zajęte fotele z koszyka.
- **Obsługa błędów i strona 404:** Dedykowany widok 404, dostępne komunikaty walidacji formularzy (`role="alert"`), obsługa wygaśnięcia sesji (`401`) oraz komunikaty bramy (`503`) w razie niedostępności mikroserwisu.

## Stos technologiczny

| Warstwa | Technologie |
| --- | --- |
| **Frontend** | React 19, React Router 7 (`react-router-dom`), Redux Toolkit (`@reduxjs/toolkit`), React Redux, Vite 8 |
| **Stylowanie** | Czysty CSS3 (`frontend/src/index.css`) — zmienne CSS (`:root` custom properties), CSS Grid, Flexbox, responsywne zapytania `@media` (bez Tailwind CSS i bez zewnętrznych bibliotek komponentów UI) |
| **Backend** | Node.js 22 (ES Modules), Express 5, `http-proxy-middleware`, `jsonwebtoken` (JWT), `bcryptjs`, `cors` |
| **Testy** | Vitest 5, React Testing Library (`@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`), Supertest, `jsdom` |
| **Jakość kodu i narzędzia** | `oxlint` (linter reguł React i JavaScript), `concurrently` (równoległe uruchamianie serwisów lokalnie) |
| **Infrastruktura i CI/CD** | Docker (wieloetapowe obrazy), Docker Compose (health checki i nazwane wolumeny), Nginx (serwowanie SPA i reverse proxy `/api/`), GitHub Actions |

## Architektura systemu

<p align="center">
  <img src="docs/architecture-diagram.png" alt="Diagram architektury systemu SeatSync (GitDiagram)" width="840" />
</p>

<p align="center">
  <sub>Diagram architektury wygenerowany na podstawie repozytorium przez <a href="https://gitdiagram.com/hue-alt/seatsync">gitdiagram.com/hue-alt/seatsync</a></sub>
</p>

Projekt składa się z niezależnej aplikacji SPA na froncie oraz czterech wyspecjalizowanych serwisów backendowych komunikujących się przez HTTP:

- **Aplikacja przeglądarkowa (`frontend/`):** Aplikacja React 19 inicjalizowana w `main.jsx` i `App.jsx`, korzystająca z centralnego magazynu stanu Redux (`store.js`) podzielonego na trzy slice'y domenowe (`eventsSlice.js`, `authSlice.js`, `bookingSlice.js`). W kontenerze produkcyjnym zbudowane pliki statyczne serwuje **Nginx**, który obsługuje routing SPA (`try_files`) oraz przekazuje zapytania `/api/*` do `api-gateway:8080`.
- **`api-gateway` (port `8080`):** Jedyny punkt wejścia do backendu dla ruchu `/api/*`. Przekierowuje `/api/auth` do `auth-service`, `GET /api/events` do `events-service` (blokując z zewnątrz metody inne niż `GET` kodem `405 Method Not Allowed`) oraz `/api/bookings` do `booking-service`, usuwając prefiks `/api`. Udostępnia również zbiorczy endpoint `/api/health` z pomiarem czasu odpowiedzi każdego serwisu.
- **`auth-service` (port `3004`):** Obsługuje rejestrację użytkowników, weryfikację haseł (`bcryptjs`), wystawianie 2-godzinnych tokenów JWT oraz odczyt aktualnej sesji (`/auth/me`).
- **`events-service` (port `3001`):** Przechowuje katalog wydarzeń, układ sal, stawki cenowe oraz listy zajętych miejsc. Udostępnia odczyt wydarzeń oraz wewnętrzny endpoint `POST /events/:id/reserve-seats` wywoływany przez `booking-service`.
- **`booking-service` (port `3002`):** Weryfikuje tokeny JWT, sprawdza poprawność współrzędnych miejsc względem wymiarów sali pobranych z `events-service`, wylicza wiążącą cenę biletów po stronie serwera, rezerwuje fotele w `events-service` i zapisuje potwierdzone rezerwacje.

Serwisy nie współdzielą ze sobą kodu ani plików z danymi; `auth-service` oraz `booking-service` korzystają jedynie ze wspólnego sekretu `JWT_SECRET` do podpisywania i weryfikacji tokenów.

## Struktura repozytorium

```text
SeatSync/
├── .github/workflows/ci.yml       # GitHub Actions CI: weryfikacja frontendu + testy API booking-service
├── docker-compose.yml             # Orkiestracja 5 kontenerów z health checkami i nazwanymi wolumenami
├── docs/
│   └── architecture-diagram.png   # Diagram architektury projektu (z gitdiagram.com)
├── package.json                   # Główne skrypty deweloperskie (`npm run dev`, `npm run dev:services`)
├── frontend/
│   ├── Dockerfile                 # Build wieloetapowy: Node 22 (Vite build) -> Nginx Alpine
│   ├── nginx.conf                 # Fallback SPA (`try_files`) + reverse proxy `/api/` do api-gateway
│   ├── vite.config.js             # Proxy deweloperskie `/api` -> localhost:8080 + konfiguracja Vitest
│   ├── .oxlintrc.json             # Konfiguracja lintera oxlint (reguły React i oxc)
│   └── src/
│       ├── main.jsx               # Punkt wejścia React + Redux Provider
│       ├── App.jsx                # BrowserRouter, definicje tras, odtwarzanie sesji
│       ├── index.css              # Czysty CSS3: zmienne projektowe, układy Grid/Flexbox, responsywność
│       ├── components/            # Navbar, Footer, EventCard, SeatGrid, Seat, BookingSummary,
│       │                          # ReservationTimer, NotificationBanner, ProtectedRoute (+ testy)
│       ├── pages/                 # HomePage, EventBookingPage, AuthPage, MyBookingsPage, NotFoundPage
│       ├── store/                 # store.js + slices/ (authSlice, eventsSlice, bookingSlice + testy)
│       └── utils/                 # pricing.js + pricing.test.js
└── services/
    ├── api-gateway/               # Reverse proxy w Expressie + zagregowany `/api/health`
    ├── auth-service/              # Rejestracja, logowanie, `/auth/me`, `data/users.json`
    ├── events-service/            # Katalog wydarzeń i zajętość miejsc, `data/events.json`
    └── booking-service/           # Autoryzowane rezerwacje, `data/bookings.json`, `booking.test.js`
```

## Uruchomienie projektu

### Wariant 1: Docker Compose (zalecany)

Wymagany jest **Docker** wraz z **Docker Compose**.

```bash
git clone https://github.com/hue-alt/SeatSync.git
cd SeatSync
docker compose up --build
```

Po zbudowaniu obrazów i przejściu testów zdrowia (health checków):

- **Aplikacja webowa:** <http://localhost:5173>
- **Status API Gateway:** <http://localhost:8080/api/health>

Zatrzymanie środowiska: `Ctrl+C` lub `docker compose down`. Aby usunąć również wolumeny z zapisanymi danymi (utworzone konta, rezerwacje i nowo zajęte miejsca):

```bash
docker compose down -v
```

### Wariant 2: Uruchomienie lokalne (tryb deweloperski)

Wymagany jest **Node.js 22** oraz **npm**.

```bash
git clone https://github.com/hue-alt/SeatSync.git
cd SeatSync

# Instalacja zależności w katalogu głównym, każdym mikroserwisie oraz frontendzie
npm install
npm --prefix services/auth-service install
npm --prefix services/events-service install
npm --prefix services/booking-service install
npm --prefix services/api-gateway install
npm --prefix frontend install

# Jednoczesne uruchomienie 4 serwisów backendowych + serwera deweloperskiego Vite
npm run dev
```

Aplikacja będzie dostępna pod adresem <http://localhost:5173>. Serwer deweloperski Vite przekazuje zapytania `/api` do bramy pod adresem `http://localhost:8080`.

| Komponent | Domyślny port lokalny |
| --- | --- |
| `frontend` (serwer Vite) | `5173` |
| `api-gateway` | `8080` |
| `events-service` | `3001` |
| `booking-service` | `3002` |
| `auth-service` | `3004` |

Uruchomienie wyłącznie serwisów backendowych (bez Vite): `npm run dev:services`.

> **Uwaga:** W trybie lokalnym (poza Dockerem) serwisy zapisują zmiany bezpośrednio w plikach `services/*/data/*.json` śledzonych przez Gita. Aby po testach przywrócić początkowy stan danych, wykonaj `git checkout -- services/*/data`.

## Zmienne środowiskowe

Wszystkie zmienne posiadają wartości domyślne, dlatego projekt uruchamia się od razu bez konieczności tworzenia pliku `.env`.

| Zmienna | Gdzie używana | Wartość domyślna | Opis |
| --- | --- | --- | --- |
| `JWT_SECRET` | `auth-service`, `booking-service` | `dev-secret` | Wspólny sekret do podpisywania i weryfikacji tokenów JWT. Musi być identyczny w obu serwisach. **Wymaga zmiany poza środowiskiem deweloperskim.** |
| `PORT` | wszystkie serwisy backendowe | zależnie od serwisu | Port HTTP nasłuchiwania (`8080`, `3004`, `3001`, `3002`). |
| `AUTH_SERVICE_URL` | `api-gateway` | `http://localhost:3004` | Adres docelowy `auth-service`. |
| `EVENTS_SERVICE_URL` | `api-gateway`, `booking-service` | `http://localhost:3001` | Adres docelowy `events-service`. |
| `BOOKING_SERVICE_URL` | `api-gateway` | `http://localhost:3002` | Adres docelowy `booking-service`. |
| `GATEWAY_PORT` | `docker-compose.yml` | `8080` | Port hosta mapowany na kontener `api-gateway` (`8080`). |
| `FRONTEND_PORT` | `docker-compose.yml` | `5173` | Port hosta mapowany na kontener Nginx frontendu (`80`). |

Przykład uruchomienia z własnym sekretem JWT:

```bash
JWT_SECRET=moj-tajny-klucz docker compose up --build
```

## Przepływ rezerwacji krok po kroku

1. **Przeglądanie repertuaru:** `HomePage` wywołuje `fetchEvents()` (`GET /api/events`) i filtruje listę wydarzeń po stronie klienta według wybranej kategorii oraz wpisanej frazy.
2. **Wczytanie sali:** Wejście na `/events/:id` montuje `EventBookingPage`, resetuje wybór przy zmianie aktywnego wydarzenia, pobiera `GET /api/events/:id` i renderuje `SeatGrid` na podstawie pól `rows`, `cols`, `vipRows` oraz `occupiedSeats`. Zajęte fotele mają atrybut `disabled`.
3. **Wybór foteli:** Kliknięcie wolnego miejsca wywołuje `toggleSeat(seatId)`. Wybór pierwszego miejsca ustawia `lockExpiresAt` (`Date.now() + 5 minut`) i uruchamia `ReservationTimer`. Po odliczeniu do `00:00` wybór jest czyszczony, a na ekranie pojawia się baner z informacją o wygaśnięciu czasu.
4. **Podsumowanie na żywo i obsługa gościa:** `BookingSummary` przelicza ceny poszczególnych miejsc oraz kwotę łączną przy każdej zmianie foteli lub typu biletu (`normal` / `student`).
   - **Gość (niezalogowany):** Nie widzi edytowalnych pól formularza danych nabywcy (dzięki czemu nie traci wpisanych danych); zamiast nich widzi informację z linkiem `zaloguj się` przekazującym `state={{ from: location }}`. Po zalogowaniu lub rejestracji na `/login` komponent `AuthPage` przekierowuje z powrotem na `/events/:id` z zachowanymi w Reduxie miejscami.
   - **Zalogowany użytkownik:** Widzi formularz nabywcy wstępnie uzupełniony imieniem i e-mailem z konta (z możliwością zmiany danych posiadacza biletu) oraz checkbox akceptacji regulaminu. Walidacja po stronie klienta sprawdza wypełnienie pól, format adresu e-mail oraz akceptację regulaminu jeszcze przed wysłaniem zapytania sieciowego.
5. **Przetwarzanie po stronie serwera (`POST /api/bookings` w `booking-service`):**
   1. Weryfikuje token JWT z nagłówka `Authorization: Bearer <token>` (`401` przy braku lub niepoprawnym tokenie).
   2. Waliduje dane wejściowe: niepustą tablicę `seats`, dozwolony `ticketType` (`normal` lub `student`), składnię identyfikatorów miejsc (`RządNumer`) oraz poprawność adresu e-mail nabywcy (`400` przy błędnych danych).
   3. Pobiera aktualne dane wydarzenia z `events-service` (`404` gdy nie istnieje, `502`/`503` przy błędzie komunikacji).
   4. Sprawdza, czy wszystkie wybrane miejsca mieszczą się w granicach sali `event.rows` oraz `1..event.cols` (`400` przy miejscach spoza sali).
   5. **Samodzielnie wylicza łączną cenę po stronie serwera** — kwoty z przeglądarki nie są przesyłane ani brane pod uwagę.
   6. Wywołuje `POST /events/:id/reserve-seats` w `events-service`. Jeśli którekolwiek miejsce znajduje się już w `occupiedSeats`, `events-service` zwraca `409 Conflict` z listą `conflicts`, którą `booking-service` przekazuje klientowi.
   7. Generuje kod biletu (`SS-XXXXXX`), zapisuje rezerwację w `data/bookings.json` i zwraca `201 Created`.
6. **Reakcja interfejsu użytkownika:**
   - **`201 Created`:** Czyści wybrane fotele, resetuje typ biletu do `normal`, wyświetla baner potwierdzenia z kodem biletu i przekierowuje na `/bookings`.
   - **`401 Unauthorized`:** Wylogowuje wygasłą sesję i przekierowuje na `/login` z zachowaniem adresu powrotnego.
   - **`409 Conflict`:** Wyświetla komunikat o konflikcie, ponownie pobiera `/api/events/:id` w celu odświeżenia mapy sali i usuwa nowo zajęte miejsca z bieżącego wyboru.

### Zasady naliczania cen

```text
cenaMiejsca = zaokrąglij_2( (basePrice + (czyRządVip ? vipSurcharge : 0)) * (ticketType === 'student' ? 0.7 : 1.0) )
cenaŁączna  = zaokrąglij_2( suma(cenaMiejsca dla każdego wybranego miejsca) )
```

Przykład dla wydarzenia *Diuna: Część Druga (IMAX)* (`basePrice = 42`, `vipSurcharge = 18`, `vipRows = ["D"]`) przy wyborze biletu **Ulgowego (−30%)** dla miejsc `A1` (zwykłe) oraz `D1` (VIP):
`42 × 0,7 + (42 + 18) × 0,7 = 29,40 + 42,00 = 71,40 zł`.

## Architektura frontendu

### Trasy aplikacji

| Ścieżka | Komponent strony | Dostęp |
| --- | --- | --- |
| `/` | `HomePage` — siatka repertuaru, przyciski filtrów kategorii, wyszukiwarka | Publiczny |
| `/events/:id` | `EventBookingPage` — interaktywna mapa sali i podsumowanie rezerwacji | Publiczny (potwierdzenie zakupu wymaga logowania) |
| `/login` | `AuthPage` — formularze logowania i rejestracji z przekierowaniem powrotnym | Publiczny |
| `/bookings` | `MyBookingsPage` — lista potwierdzonych biletów użytkownika | Chroniony (`ProtectedRoute` -> przekierowuje na `/login`) |
| `*` | `NotFoundPage` — widok 404 z linkiem powrotu do repertuaru | Publiczny |

### Zarządzanie stanem (Redux Toolkit)

| Slice | Zakres odpowiedzialności |
| --- | --- |
| `auth` (`authSlice.js`) | Przechowuje `user`, `token`, `status` i `error`. Akcje asynchroniczne: `loginUser`, `registerUser`, `fetchCurrentUser`; reduktor: `logout`. Synchronizuje `seatsync_token` oraz `seatsync_current_user` z `localStorage` i weryfikuje ważność sesji przy starcie `App.jsx`. |
| `events` (`eventsSlice.js`) | Przechowuje `items`, `selectedCategory`, `searchQuery`, `status` i `error`. Akcja asynchroniczna: `fetchEvents`. |
| `booking` (`bookingSlice.js`) | Przechowuje `activeEventId`, `selectedSeats`, `ticketType`, `lockExpiresAt`, `submitStatus` i `notification`. Akcja asynchroniczna: `submitBooking`; reduktory: `selectEventForBooking`, `toggleSeat`, `removeOccupiedSeats`, `setTicketType`, `clearSelection`, `showNotification`, `clearNotification`. |

### Komponenty i stylowanie CSS

- **Komponenty:** `Navbar` (licznik wybranych miejsc `Koszyk (N)` oraz stan logowania), `EventCard`, `SeatGrid` i `Seat` (dynamiczna liczba kolumn przekazywana zmienną CSS `--cols`, automatyczna środkowa alejka, blokada zajętych foteli), `BookingSummary` (podsumowanie cen + formularz `BuyerForm` kluczowany po `user.id`), `ReservationTimer`, `NotificationBanner`, `ProtectedRoute`, `Footer`.
- **Stylowanie (`frontend/src/index.css`):** Całość warstwy wizualnej napisano w **czystym CSS3** — bez Tailwind CSS i bez zewnętrznych bibliotek stylów. Zastosowano zmienne CSS w `:root` (paleta marki, kolory powierzchni, stany foteli i akcenty VIP), **CSS Grid** dla 3-kolumnowego nagłówka, siatki kart wydarzeń, 2-kolumnowego widoku rezerwacji oraz dynamicznych rzędów sali (`grid-template-columns: 110px repeat(var(--cols, 6), auto)`), **Flexbox** dla kontrolek i kart, poziome przewijanie sali (`.seats-scroll`) dla szerokich sal koncertowych oraz punkt przełamania `@media (max-width: 900px)`.

## Backend i REST API

Wszystkie publiczne endpointy są udostępniane przez `api-gateway` (`http://localhost:8080`). Brama usuwa prefiks `/api` przed przekazaniem żądania do odpowiedniego serwisu (np. `/api/auth/login` -> `auth-service` `/auth/login`).

### Stan systemu (Health Check)

| Metoda | Ścieżka | Opis |
| --- | --- | --- |
| `GET` | `/api/health` | Zbiorczy raport zdrowia odpytujący `auth-service`, `events-service` i `booking-service` z limitem czasu 2 s. Zwraca dla każdego serwisu status `up`/`down`, czas `responseTimeMs` oraz ogólny `status` (`ok` lub `degraded`). |

Każdy mikroserwis wystawia również własny wewnętrzny endpoint `GET /health` wykorzystywany przez health checki Dockera.

### Autoryzacja (`auth-service`)

| Metoda | Ścieżka | Opis |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Body: `{ name, email, password }` (`password` min. 6 znaków). Normalizuje e-mail do małych liter, haszuje hasło przez `bcryptjs` (koszt 10) i zwraca `201` z `{ token, user }`. Zwraca `400` dla błędnych danych lub `409` przy zajętym adresie e-mail. |
| `POST` | `/api/auth/login` | Body: `{ email, password }`. Zwraca `200` z `{ token, user }` (token JWT ważny 2 godziny) lub `401` przy nieprawidłowych danych logowania. |
| `GET` | `/api/auth/me` | Nagłówek: `Authorization: Bearer <token>`. Weryfikuje token JWT i zwraca `200` z `{ user }` lub `401`. |

### Wydarzenia (`events-service`)

| Metoda | Ścieżka | Opis |
| --- | --- | --- |
| `GET` | `/api/events` | Zwraca listę wydarzeń. Obsługuje opcjonalne parametry zapytania `category` (np. `Kino`, `Koncert`, `Stand-up`, `Teatr`) oraz `q` (szukana fraza). |
| `GET` | `/api/events/:id` | Zwraca szczegóły wybranego wydarzenia lub `404`. |

Wewnętrzna operacja zajmowania miejsc (`POST /events/:id/reserve-seats`) jest wywoływana wyłącznie przez `booking-service` w sieci wewnętrznej. `api-gateway` przepuszcza na `/api/events` tylko metodę `GET` (dla pozostałych metod zwraca `405 Method Not Allowed`), dzięki czemu nie można zająć miejsc z zewnątrz z pominięciem autoryzacji i procesu rezerwacji.

### Rezerwacje (`booking-service`)

Oba endpointy wymagają nagłówka `Authorization: Bearer <token>`.

| Metoda | Ścieżka | Opis |
| --- | --- | --- |
| `GET` | `/api/bookings` | Zwraca listę potwierdzonych rezerwacji zalogowanego użytkownika (filtrowaną po `userId` z tokenu JWT). |
| `POST` | `/api/bookings` | Body: `{ eventId, seats, ticketType, customerName?, customerEmail? }` (`ticketType`: `'normal'` \| `'student'`). Waliduje miejsca, wylicza cenę na serwerze, rezerwuje fotele w `events-service` i zwraca `201` z `{ message, booking }`. |

Kody błędów dla `POST /api/bookings`: `400` (pusta lub niepoprawna lista miejsc, błędny typ biletu lub niepoprawny e-mail), `401` (brak lub wygasły token), `404` (nie znaleziono wydarzenia), `409` (miejsce już zajęte — odpowiedź zawiera tablicę `conflicts`), `502` / `503` (błąd lub niedostępność `events-service`).

Przykładowy przepływ z użyciem `curl`:

```bash
# 1. Rejestracja użytkownika
curl -X POST http://localhost:8080/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Jan Kowalski","email":"jan@example.com","password":"secret123"}'

# 2. Utworzenie rezerwacji (podstaw token z powyższej odpowiedzi pod $TOKEN)
curl -X POST http://localhost:8080/api/bookings \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"eventId":"cinema-dune","seats":["A1","D1"],"ticketType":"student"}'
```

## Model danych

**Wydarzenie** (`services/events-service/data/events.json`):

```json
{
  "id": "cinema-dune",
  "title": "Diuna: Część Druga (IMAX)",
  "category": "Kino",
  "date": "2026-11-28T19:30:00",
  "venue": "Sala IMAX #1",
  "basePrice": 42,
  "vipSurcharge": 18,
  "rows": ["A", "B", "C", "D"],
  "cols": 6,
  "vipRows": ["D"],
  "occupiedSeats": ["C3", "D4"]
}
```

Identyfikator fotela składa się z oznaczenia rzędu oraz numeru kolumny (np. `A1`, `D4`). Domyślnie przygotowanych jest 6 wydarzeń w czterech kategoriach: `cinema-dune` (*Kino*), `concert-linkin-park` (*Koncert*), `standup-kowalski` (*Stand-up*), `theater-wielki` (*Teatr*), `cinema-interstellar` (*Kino*) oraz `concert-taco` (*Koncert*).

**Rezerwacja** (`services/booking-service/data/bookings.json`): `id`, `code` (np. `SS-602683`), `userId`, `customerName`, `customerEmail`, `eventId`, `eventTitle`, `date`, `venue`, `seats`, `ticketType`, `totalPrice`, `createdAt`.

**Użytkownik** (`services/auth-service/data/users.json`): `id`, `name`, `email`, `passwordHash`.

## Testy i CI

```bash
# Frontend: linter, testy jednostkowe/komponentowe oraz produkcyjny build
cd frontend
npm run lint
npm test -- --run
npm run build

# Booking Service: testy integracyjne REST API
cd services/booking-service
npm test -- --run
```

| Plik testowy | Weryfikowane zachowanie |
| --- | --- |
| `frontend/src/utils/pricing.test.js` | Sumowanie cen zwykłych miejsc, dopłata za rząd VIP, zniżka studencka 30%, pusta lista miejsc (`4` testy) |
| `frontend/src/store/slices/slices.test.js` | Dodawanie/usuwanie foteli i cykl życia licznika `lockExpiresAt`, reset wyboru przy zmianie wydarzenia, czyszczenie sesji po `logout` (`3` testy) |
| `frontend/src/components/SeatGrid.test.jsx` | Zajęte miejsca są zablokowane (`disabled`) i ignorują kliknięcia; wolne miejsca aktualizują stan w Reduxie (`1` test) |
| `frontend/src/components/BookingSummary.test.jsx` | Przycisk potwierdzenia wyłączony bez wybranych miejsc; widok gościa ukrywa formularz oraz przycisk wysyłki i udostępnia link `/login` bez wywołania `fetch`; walidacja formatu e-maila blokuje błędny zapis po stronie klienta (`3` testy) |
| `services/booking-service/booking.test.js` | `401` bez nagłówka `Authorization`, `400` dla pustych/niepoprawnych miejsc, `201` z wyliczeniem kwoty po stronie serwera, `409` przy konflikcie zajętych miejsc (`4` testy) |

Workflow GitHub Actions [`.github/workflows/ci.yml`](.github/workflows/ci.yml) uruchamia się przy każdym `push` oraz `pull_request` do gałęzi `main` w dwóch równoległych zadaniach na Node.js 22: **Frontend (Lint, Tests & Build)** oraz **Booking Service API Tests (Auth & Conflicts)**.

## Konteneryzacja (Docker)

- Każdy serwis backendowy posiada własny `Dockerfile` oparty na obrazie `node:22-alpine` z instalacją wyłącznie zależności produkcyjnych (`npm ci --omit=dev`).
- Frontend budowany jest dwuetapowo: etap `node:22-alpine` kompiluje paczkę produkcyjną Vite (`npm run build`), a etap `nginx:alpine` serwuje statyczne pliki z `nginx.conf`.
- Każdy kontener ma zdefiniowany `healthcheck`, a `depends_on` z warunkiem `condition: service_healthy` wymusza prawidłową kolejność uruchamiania: `events-service` -> `booking-service`, następnie `auth-service` + `events-service` + `booking-service` -> `api-gateway` -> `frontend`.
- Na maszynę hosta wystawione są wyłącznie dwa porty: frontend (`5173:80`) oraz brama (`8080:8080`). Mikroserwisy komunikują się wyłącznie w prywatnej sieci mostkowej `seatsync`.
- Nazwane wolumeny (`auth-data`, `events-data`, `booking-data`) utrwalają katalogi `/app/data` pomiędzy restartami kontenerów.

## Decyzje projektowe i znane ograniczenia

- **Pliki JSON zamiast relacyjnej bazy danych:** Warstwa zapisu korzysta z plików JSON na wolumenach Dockera, dzięki czemu projekt nie wymaga zewnętrznych zależności bazodanowych, skupiając się na architekturze SPA (React + Redux), komunikacji przez API Gateway, konteneryzacji i CI. Operacje plikowe są synchroniczne, a rezerwacja pomiędzy dwoma serwisami nie stanowi transakcji bazodanowej; w wariancie produkcyjnym warstwę tę zastąpiłby PostgreSQL z transakcjami SQL.
- **5-minutowy licznik po stronie przeglądarki:** `ReservationTimer` pełni funkcję pomocniczą UX w przeglądarce i nie zakłada blokady na serwerze. O ostatecznym przydziale foteli decyduje moment wywołania `POST /api/bookings` i zapis w `events-service`, który spóźnionemu żądaniu zwraca `409 Conflict`.
- **Token JWT w `localStorage`:** Wybrany ze względu na prostą obsługę nagłówka `Authorization: Bearer` w architekturze SPA; docelowym usprawnieniem bezpieczeństwa byłoby przeniesienie sesji do ciasteczek `HttpOnly`.
- **Domyślny sekret deweloperski:** Wartość `dev-secret` dla `JWT_SECRET` służy wyłącznie do bezkonfiguracyjnego startu lokalnego i poza środowiskiem deweloperskim powinna zostać nadpisana.
- **Zakres funkcjonalny:** Płatności online, wysyłka biletów e-mailem, anulowanie rezerwacji z poziomu UI oraz panel administracyjny celowo nie wchodzą w zakres projektu.
