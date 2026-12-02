# NEXUS LAPTOPS

A dark, motion-rich laptop storefront built with Vite, React, Tailwind CSS, Three.js, and Vercel serverless functions. The API and frontend deploy together as one Vercel project. Product, cart, auth, and order data are stored in PostgreSQL.

## Requirements

- Node.js 20 or newer and npm
- A Neon PostgreSQL database
- Git and a GitHub account for deployment

## 1. Create and seed the Neon database

1. Create a project at [neon.tech](https://neon.tech/) and choose a region close to your users.
2. In the Neon project dashboard, open **SQL Editor**.
3. Open `db/schema.sql` in this repository, copy its complete contents into the SQL Editor, and run it.
4. Open `db/seed.sql`, copy its complete contents into the SQL Editor, and run it.
   - To import everything in a single run, use `db/database.sql` instead of steps 3 and 4.
5. In Neon, open **Dashboard → Connect** and copy the connection string. Use the pooled connection string for serverless deployments. Keep the password private.

The seed creates 12 products across Gaming, Ultrabook, Workstation, and Student categories, plus these demo accounts:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@nexus.example` | `NexusAdmin#2026` |
| Customer | `alex@example.com` | `NexusCustomer#2026` |

Change the demo passwords and admin email before using a public deployment. The seed can be run again safely; it updates the sample products and does not overwrite existing user passwords.

## 2. Configure and run locally

From the repository root:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and set:

```dotenv
DATABASE_URL=your-Neon-pooled-connection-string
JWT_SECRET=your-long-random-secret-at-least-24-characters
```

Generate a suitable secret with Node.js:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the generated value into `JWT_SECRET` in `.env`. Do not use a fixed example secret; restart `npm run dev` after changing environment values. For Vercel, add the generated value under **Project Settings → Environment Variables** and redeploy.

Install dependencies and start Vite:

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The Vite dev server runs the same API handler locally, so the complete app works from `npm run dev`. The Vercel CLI is optional if you want to test Vercel's local function runtime:

```powershell
npm install --global vercel
vercel dev
```

Set the same `DATABASE_URL` and `JWT_SECRET` in your local Vercel environment when prompted, or link the project and run `vercel env pull .env.local`. Do not commit `.env` or `.env.local`.

Check the database connection at `http://localhost:5173/api/health`. A successful response is `{"status":"ok","database":"connected"}`. If it reports that `DATABASE_URL` is not configured, create `.env` from `.env.example` and add the Neon URL; if it reports a connection error, verify the host, password, database name, and Neon network access.

Run the production build before deploying:

```powershell
npm run build
```

## 3. Push to a public GitHub repository

Create an empty public repository on GitHub (do not initialize it with a README), then from this project directory:

```powershell
git add .
git commit -m "Build NEXUS LAPTOPS storefront"
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/YOUR_REPOSITORY.git
git push -u origin main
```

If `origin` is already configured, inspect it with `git remote -v` and update it only if needed. Never commit `.env`, database credentials, or production secrets.

## 4. Deploy to Vercel

1. Sign in at [vercel.com](https://vercel.com/) and choose **Add New → Project**.
2. Import the public GitHub repository.
3. Keep the project root at the repository root. Vercel detects Vite; use `npm run build` as the build command and `dist` as the output directory.
4. Add `DATABASE_URL` and `JWT_SECRET` under **Project Settings → Environment Variables** for Production (and Preview if desired). Use the Neon pooled URL and a unique random secret.
5. Deploy. Vercel builds the React app and deploys the Node.js API functions in the same project. `api/router.js` forwards nested paths such as `/api/auth/register` to the shared handler; `vercel.json` contains the rewrite.
6. Open the production URL, test registration and checkout, then sign in with the seeded admin to manage products and order status.

`vercel.json` sends nested API paths through the shared Node.js function and non-API paths to the SPA entry point. No separate backend deployment or frontend API URL is needed.

The GitHub Actions workflow at `.github/workflows/ci.yml` runs `npm ci`, the dependency audit, and the production build on pushes and pull requests. Connect the repository to Vercel to have Vercel create preview deployments for pull requests and production deployments from the production branch.

## Features

- Product catalogue search, category/brand/RAM/price filters, sorting, details, and variant finish selection
- Procedural Three.js laptop viewer with OrbitControls; optional `.glb` files can be placed in `public/models` and referenced by `model_url`
- Customer registration/login with bcrypt password hashes and an httpOnly, signed JWT cookie
- User-specific cart, stock-checked cart operations, and transactional checkout with stock reservation
- Order history, order status updates, and admin product CRUD/stock management
- Motion-enhanced responsive storefront with reduced-motion support

## API routes

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/products`, `GET /api/products/:id`, `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`
- `GET /api/cart`, `POST /api/cart`, `PUT /api/cart`, `DELETE /api/cart`
- `POST /api/orders`, `GET /api/orders`, `GET /api/admin/orders`, `PUT /api/admin/orders?id=:id`
- `GET /api/health` (database connectivity check)

Product create/update/delete and admin order operations require a signed-in admin. Configure a real Neon database and Vercel environment variables before testing database-backed flows; production credentials are not included in this repository.
