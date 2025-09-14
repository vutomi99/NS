This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).
Road Traffic Manager (RTM) - Scaffold

This repo is a Next.js app. I've added scaffolded role views, API stubs, and design docs to match the workflows you provided.

What's included (added files):

- `src/app/admin/page.tsx` - Admin portal landing (scaffold)
- `src/app/office/page.tsx` - Office portal landing (scaffold)
- `src/app/public/page.tsx` - Public portal landing (scaffold)
- `src/app/api/*` - API route stubs (vehicles, violations, alpr/scan, payments/webhook, roadworthiness, fraud/scan)
- `docs/rtm_design.md` - Design notes, sequences, AI/ALPR strategy
- `docs/openapi.yaml` - Minimal OpenAPI scaffold
- `docs/erd.mmd` - ER diagram (Mermaid) sketch

How to run the scaffold locally

```powershell
npm install
npm run dev
```

Then visit:

- http://localhost:3000/admin
- http://localhost:3000/office
- http://localhost:3000/public

Next steps I can take (pick one or more):

- Wire a local SQLite dev database and generate Prisma models from the sketched ERD.
- Expand the OpenAPI spec with detailed request/response schemas for each endpoint.
- Add UI forms and flows for: officer recording violations (including offline sync), ALPR logs viewer, and public payments integration (mock gateway).
- Create CI checks or unit tests for API stubs.

Tell me which you'd like me to implement next and I'll proceed.

Prisma (local development)

1. Copy `.env.example` to `.env` and set `DATABASE_URL` to your MySQL connection string.
2. Install dependencies and Prisma packages:

```powershell
npm install
```

3. Generate Prisma client:

```powershell
npm run prisma:generate
```

4. If you want to create migration files (against an empty database):

```powershell
npm run prisma:migrate:dev
```

After generating the client you can run the app and the API route `/api/vehicles?plate=ABC123GP` will use Prisma to query your database.

Prisma (optional) - how to wire to your existing MySQL DB

1. Install Prisma and generate client:

```powershell
npm install prisma --save-dev
npx prisma generate
```

2. Update `.env` with your DATABASE_URL (example in `.env.example`).

3. To introspect an existing database and generate models from it:

```powershell
npx prisma db pull
npx prisma generate
```

4. If you prefer the provided schema, run migrations against a dev database (be careful when pointing at production):

```powershell
npx prisma migrate dev --name init
```

If you want, I can run the introspect/migrate steps locally against your DB if you allow me to run terminal commands and confirm connection details.

Auth (JWT session)

The scaffold now sets an HTTP-only JWT cookie when logging in.

- Ensure `.env` contains a `JWT_SECRET` (already added as placeholder).
- Login endpoint: `POST /api/auth/login` will set cookie `rtm_session` on success.
- Logout endpoint: `DELETE /api/auth/login` will clear the cookie.

Test login with seeded user:

```powershell
# ID: 8501015049083
# Password: password
npx httpie POST http://localhost:3000/api/auth/login idNumber==8501015049083 password==password
```

After login, protected routes `/admin` and `/office` are protected by middleware and will redirect to `/login` if no valid session cookie is present.
