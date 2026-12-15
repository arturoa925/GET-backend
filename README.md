# GET (backend)

API for **GET** — the developer insights network. Pair with the [frontend](https://github.com/kalisurf3r/GET-frontend).

## Stack

- Node / Express
- PostgreSQL + Sequelize
- JWT auth
- Google & GitHub OAuth
- SendGrid (follow / profile emails)

## Setup

1. Copy env placeholders and fill in secrets:

```bash
cp .env.example .env
```

2. Install and run:

```bash
npm i
npm start
# or with nodemon:
npm run watch
```

Default port: **3004**.

### Required env

| Variable | Purpose |
| -------- | ------- |
| `DB_NAME`, `DB_USER`, `DB_PW` | Postgres |
| `JWT_SECRET` | Sign session tokens |
| `SENDGRID_API_KEY` | Outbound email (optional for local browse) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub OAuth |
| `GOOGLE_REDIRECT_URI` | e.g. `http://127.0.0.1:3004/auth/google/callback` |
| `GITHUB_REDIRECT_URI` | e.g. `http://127.0.0.1:3004/auth/github/callback` |
| `CLIENT_WEB_URL` | Frontend origin, e.g. `http://localhost:5173` |

Register the redirect URIs in the Google Cloud and GitHub OAuth apps.

## Main routes

| Area | Paths |
| ---- | ----- |
| Users | `/users/signup`, `/users/login`, `/users/:id` |
| Auth | `/auth/google`, `/auth/github`, `/auth/me` |
| Posts | `/posts`, likes/dislikes, updates |
| Comments | `/comments` (create requires JWT) |
| Unsubscribe | `/unsubscribe/:token` |

## CORS

Allowed origins include local Vite (`http://localhost:5173`) and the deployed frontend.

## Help

Reach out via the email on my [GitHub profile](https://github.com/kalisurf3r).
