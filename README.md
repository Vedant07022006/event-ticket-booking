# Event Ticket Booking System

A full-stack Event Ticket Booking System built with TypeScript, Express, MongoDB (Mongoose transactions), React, and Tailwind CSS using Test-Driven Development (TDD).

## Overview

Users can register, sign in, browse upcoming events, search by name, venue, category, date range, or price range, reserve seats atomically, and cancel confirmed bookings before an event starts. Admins can create events, edit details, add seat capacity, and delete unbooked events.

Key guarantees:
- **Atomic seat reservations & cancellations**: Conditional updates inside MongoDB transactions prevent double-booking and ensure cancelling a booking restores seats once.
- **Unique event codes & delete protection**: Unique indexes enforce distinct event codes, and events with confirmed bookings cannot be deleted.
- **Role-based access control**: JWT authentication (`sub`, `role`) with an admin seed script for creating or promoting the first admin account.

## Tech Stack

- **Backend**: Node.js 22, TypeScript, Express 5, Mongoose 9, Zod 4, JWT (`jsonwebtoken`), `bcrypt`, `helmet`, `cors`
- **Frontend**: React 19, TypeScript, Vite, React Router 7, Tailwind CSS 4
- **Testing & Quality**: Jest, Supertest, `mongodb-memory-server` (backend); Vitest, React Testing Library, `jsdom` (frontend); ESLint & Prettier; GitHub Actions CI

## Setup

### Prerequisites
- Node.js 22+
- A MongoDB replica set URI (e.g., MongoDB Atlas)

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with your MongoDB connection string, a strong `JWT_SECRET`, `CORS_ORIGIN` (e.g. `http://localhost:5173`), and optional `ADMIN_*` seed credentials:

```bash
# Seed the initial admin account (or promote an existing user)
npm run seed:admin

# Start development server (default port 4000)
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

The Vite dev server runs at `http://localhost:5173` and proxies `/api` and `/health` requests to `http://localhost:4000`. For production deployments where the frontend and backend live on separate hosts, set `VITE_API_URL` in the frontend build environment and `CORS_ORIGIN` on the backend.

## API Endpoints

- `GET /health` — Health check
- `POST /api/auth/register` — Register a user account
- `POST /api/auth/login` — Authenticate and receive a JWT
- `GET /api/events` — List upcoming events (authenticated)
- `GET /api/events/search` — Filter upcoming events (`name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice`)
- `POST /api/events` — Create an event (admin)
- `PUT /api/events/:id` — Update event details (admin)
- `POST /api/events/:id/add-seats` — Increment seat capacity atomically (admin)
- `DELETE /api/events/:id` — Delete an unbooked event (admin)
- `POST /api/events/:id/book` — Reserve tickets atomically (authenticated)
- `GET /api/bookings/me` — List the logged-in user's bookings (authenticated)
- `POST /api/bookings/:id/cancel` — Cancel a booking before the event starts (owner)

## Test Report

### Backend (`cd backend && npm run test:cov`)
- **Test Suites**: 13 passed, 13 total
- **Tests**: 110 passed, 110 total
- **Coverage**: 95.39% Statements · 85.71% Branches · 97.50% Functions · 95.37% Lines (100% across services, models, routes, validators, errors, and utils)

### Frontend (`cd frontend && npm test`)
- **Test Files**: 6 passed, 6 total
- **Tests**: 23 passed, 23 total
- Typecheck (`npx tsc --noEmit`), ESLint (`npm run lint`), and production build (`npm run build`) all pass.

## My AI Usage

- **Tools Used**: Claude / Gemini coding assistants inside the IDE/CLI.
- **How AI Was Used**:
  - Planned the repository structure, CI pipeline, and TDD Red-Green-Refactor milestones.
  - Assisted in scaffolding the Express layered architecture, Mongoose transaction repositories, Zod validation schemas, and Jest/Supertest suites.
  - Built the React + TypeScript + Tailwind CSS frontend modules (API client, auth context, event discovery/search, booking modal, bookings cancellation, and admin console) with Vitest + React Testing Library tests.
- **Workflow Reflection**: Pairing strict TDD and automated typechecking/linting with AI accelerated boilerplate and test authoring while keeping business rules (atomic seat updates, ownership checks, and booking deletion guards) verified by tests before every commit.
