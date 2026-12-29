# Tixora Project Journey

Tixora is a full-stack event discovery and ticket reservation website built as part of **ALTA Builder 30**. This document records the idea, the main work completed so far, how the system fits together, and what remains.

## The starting point

Local events and college fests often share information across chats, forms, and social posts. That makes it hard for attendees to find dependable event details and for organizers to track reservations without overbooking.

The project idea was to bring event listings and reservations into one place. Organizers publish events with limited ticket capacity; attendees discover events, reserve tickets, and keep their tickets in one account. The original plan was a 15-day build, with payments and several advanced features left out of the first release.

## Who Tixora is for

- **Guests** can browse events and view event details.
- **Attendees** can create an account, reserve available tickets, and view their ticket wallet.
- **Organizers** can create and manage their own events and review event activity in the organizer area.
- An **admin role** is in the database design, but an admin dashboard is a later idea.

## Progress so far

| Days | Focus | Work completed |
|---|---|---|
| 1 | Plan the project | Defined the event-ticketing problem, user roles, MVP, architecture, and 15-day roadmap. |
| 2–3 | App and database foundation | Set up the React/Vite client, Express server, PostgreSQL connection, schema, and database scripts. |
| 4 | Authentication API | Added signup and login, bcrypt password hashing, signed JWT sessions, current-user lookup, and role checks. |
| 5 | Authentication interface | Added signup and login pages, connected them to the API, and restored signed-in sessions. |
| 6 | Organizer event API | Added organizer-only event creation, listing, editing, and cancellation, with ownership checks and event/ticket-capacity transactions. |
| 7 | Organizer dashboard | Added an organizer workspace for creating and managing event listings. |
| 8 | Event discovery | Added public event listings, search and filters, event details, and availability information. The client also includes sample listings for presentation. |
| 9 | Booking backend | Added authenticated reservations, availability checks, booking references, and database transactions that protect ticket capacity. |
| 10 | Attendee booking interface | Added ticket-type and quantity selection, reservation feedback, confirmation references, and a link to My Tickets. |
| 11 | QR ticket generation | Creates a separate UUID token per reserved seat and renders each token as a QR code. |
| 12 | My Tickets | Added an attendee-only ticket wallet with booking details, event information, and one QR code for each ticket. |
| 13 | QR check-in | Added organizer-only QR verification with a camera scanner where supported, manual code entry, and duplicate-scan protection. |
| 14 | Registration management | Added event-specific attendee lists, ticket counts, and checked-in totals for organizers. |
| 15 | Final verification | Verified the production build and refreshed the documentation for the completed MVP. |

### Current implementation notes

- A booking creates one ticket row for each reserved seat in the same transaction as the reservation.
- Each ticket receives a unique UUID QR token. The booking API returns ticket tokens to the attendee who owns the booking.
- Ticket history shows each ticket's check-in status after entry is recorded.
- The website has CSS entrance and hover animations, with reduced-motion support for visitors who prefer less animation.
- The client production build succeeded after the ticket and animation work.
- An end-to-end API flow was run with temporary organizer and attendee accounts: it created an event, reserved two tickets, checked the unique QR tokens and My Tickets response, then removed the temporary records.

## How the app is put together

```text
Browser: React + Vite
   │ JSON requests, session JWT
   ▼
API: Node.js + Express
   │ parameterized SQL and transactions
   ▼
Database: PostgreSQL
```

The browser calls the Express API; it does not connect directly to PostgreSQL. The server uses `pg` for database access. Authentication uses `bcryptjs` and `jsonwebtoken`. QR images are generated in the client with the `qrcode` package.

Main folders:

- `client/src/` — React screens, interactions, and styles.
- `client/public/` — logo and event images.
- `server/src/routes/` — API route definitions.
- `server/src/controllers/` — authentication, event, and booking handlers.
- `server/src/middleware/` — authentication and role checks.
- `server/sql/schema.sql` — PostgreSQL tables and indexes.
- `README.md` — product overview, setup references, API details, and progress log.
- `FEATURES.md` — original MVP feature plan.

## Main data in the database

| Table | What it stores |
|---|---|
| `users` | Attendee and organizer accounts, password hashes, and roles. |
| `events` | Event details, organizer ownership, dates, and publication status. |
| `ticket_types` | Price and capacity for an event's ticket type. |
| `bookings` | Attendee reservations, quantity, status, and booking reference. |
| `tickets` | One row per seat, with a unique QR token and check-in status. |

## Running the project locally

Open two terminal windows from the project folder.

Terminal 1, start the API:

```bash
cd server
npm install
npm run dev
```

Terminal 2, start the website:

```bash
cd client
npm install
npm run dev
```

Then open `http://127.0.0.1:5173`. The Vite development server forwards `/api` requests to the API at `http://127.0.0.1:5055`.

The server needs a `server/.env` file with `DATABASE_URL` and a strong `JWT_SECRET`. Keep `.env` private and do not commit it. The database must be reachable, and its schema must be initialized with `npm run db:init` from `server` when setting up a new database.

## Final verification notes

- The React production build completes successfully.
- The Express controller and route files pass JavaScript syntax checks.
- Run a full local demonstration with two accounts: an organizer creates and publishes an event, an attendee reserves it, then the organizer checks in its ticket.
- Camera scanning depends on browser support and camera permission; the manual ticket-code input remains available as a fallback.

Possible improvements after the MVP include payment and refunds, attendee waitlists, email confirmations, promo codes, and admin moderation.

## Project goal

Finish a working event platform with event management, safe reservations, and QR ticket check-in. Along the way, the project is intended to build practical understanding of authentication, relational data, API design, and safe updates when many people try to reserve tickets at once.
