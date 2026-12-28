# EventSpark — Event Management and Booking Platform

## Overview

EventSpark is a web-based event management and ticket booking platform built using React, Node.js, Express.js, and MySQL.

## Features

- Create and browse events.
- View individual event details.
- Book tickets with attendee details.
- Track seat availability.
- Add attendees to a waitlist when seats are unavailable.
- Cancel bookings and promote eligible waitlisted attendees.
- View event registrants.
- Send booking confirmation emails.

## Technologies

- Frontend: React, Vite, JavaScript, CSS
- Backend: Node.js, Express.js, REST API
- Database: MySQL
- Email: Nodemailer with Gmail SMTP
- Testing: Node.js built-in test runner

## Prerequisites

Install Node.js and MySQL before running the project.

## Setup

### 1. Backend

Open a terminal in the project root and run:

```bash
cd server
npm install
```

Configure `server/.env` with the required database and email settings. Never commit real credentials.

Required environment variables:

- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`
- `EMAIL_USER`
- `EMAIL_APP_PASSWORD`

Ensure the MySQL database and required tables are created before starting the backend.

Start the backend:

```bash
node server.js
```

The API uses port 5001 in the current local setup. Configure the port as needed.

### 2. Frontend

Open another terminal from the project root:

```bash
cd client
npm install
npm run dev
```

Open the local URL displayed by Vite.

## Automated Tests

From the `server` directory, run:

```bash
npm test
```

The current tests verify the API health endpoint and the 404 response for a missing event.

## Repository

https://github.com/Asfiya-1207/eventspark-platform

## Project Status

Core event creation, booking, seat availability, waitlist, cancellation, and email confirmation features have been tested locally.
