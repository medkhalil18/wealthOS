# WealthOS — Full-Stack Financial Intelligence Platform

A modular, production-ready financial dashboard with real backend, user authentication, and persistent data storage.

## Architecture

```
wealthOS/
├── backend/              # Node.js + Express + SQLite
│   ├── db/              # Database layer (better-sqlite3)
│   ├── middleware/      # Auth middleware (JWT)
│   ├── routes/          # API routes (REST)
│   └── server.js        # Entry point
├── frontend/            # Vanilla JS SPA
│   ├── css/             # Modular styles
│   ├── js/              # ES modules
│   └── index.html       # Single page
├── docker-compose.yml   # Container orchestration
└── Dockerfile           # Production build
```

## Features

- **User Authentication**: JWT-based auth with bcrypt password hashing
- **Persistent Storage**: SQLite with WAL mode for concurrency
- **Financial Dashboard**: Net worth, assets, liabilities, savings rate
- **Balance Sheet**: 50/30/20 allocation, emergency fund tracking
- **Investment Advisor**: Age-adjusted recommendations per risk profile
- **Portfolio Simulator**: Compound growth projections with Chart.js
- **Debt Strategy**: Payoff calculator with amortization charts
- **Expense Tracker**: Full CRUD transactions with categorization
- **Savings Goals**: Progress tracking with timeline estimates
- **Export Data**: JSON export of all user data

## Quick Start (Local)

```bash
# 1. Backend
cd backend
npm install
npm start

# 2. Frontend (serve with any static server)
cd ../frontend
npx serve . -p 3001
# Or open index.html directly (API calls will use localhost:3000)
```

## Docker Deployment

```bash
# Generate a secure JWT secret
export JWT_SECRET=$(openssl rand -base64 48)

# Run with Docker Compose
docker-compose up -d

# Access at http://localhost:3000
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Sign in |
| POST | /api/auth/logout | Sign out |
| GET | /api/auth/me | Get current user |
| GET | /api/profile | Get financial profile |
| PUT | /api/profile | Update profile |
| DELETE | /api/profile/reset | Reset all data |
| GET | /api/transactions | List transactions |
| POST | /api/transactions | Create transaction |
| DELETE | /api/transactions/:id | Delete transaction |
| DELETE | /api/transactions | Clear all transactions |
| GET | /api/goals | List goals |
| POST | /api/goals | Create goal |
| DELETE | /api/goals/:id | Delete goal |

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 3000 | Server port |
| NODE_ENV | development | Environment mode |
| JWT_SECRET | (required) | JWT signing key |
| JWT_EXPIRES_IN | 7d | Token expiration |
| CORS_ORIGIN | * | Allowed frontend origin |

## Security

- Passwords hashed with bcrypt (12 rounds)
- JWT tokens with httpOnly cookies
- Rate limiting on auth endpoints (10 req/15min)
- Helmet.js for security headers
- Input validation on all routes
- SQL injection prevention via parameterized queries
- XSS protection via HTML escaping in frontend

## Production Deployment

### Railway / Render / Fly.io
1. Set `NODE_ENV=production`
2. Set strong `JWT_SECRET` (64+ chars)
3. Set `CORS_ORIGIN` to your frontend domain
4. The backend serves static frontend files automatically in production mode

### VPS / Dedicated Server
```bash
git clone <repo>
cd wealthOS
# Edit .env with your settings
docker-compose up -d
# Or use PM2: cd backend && npm install && pm2 start server.js
```

## License
MIT
