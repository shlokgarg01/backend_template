# Proquity Backend
Node.js + Express API for the Proquity funding aggregator.

## Setup

1. Copy env and set your values:
   ```bash
   cp .env.example .env
   ```
2. Set `MONGODB_URI` (e.g. local MongoDB or Atlas).

## Run

- **Development** (with file watch): `npm run dev`
- **Start**: `npm start`

Server runs on `PORT` (default 4000). Health: `GET /api/health`.

## Stack

- Express, MongoDB (Mongoose), JWT, express-validator, express-rate-limit.
