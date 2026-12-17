# FURIOUS DRIVE

This is the first GitHub/Vercel-ready foundation for the FURIOUS DRIVE project.

## What's included
- Next.js website starter
- Server-only Neon PostgreSQL connection helper
- `/api/health` endpoint to test the database connection
- Initial SQL schema for players, wallet transactions, redemption codes and daily check-ins
- PWA manifest configured to prefer landscape orientation

This is a foundation, not the finished game. Authentication, admin controls, secure coin redemption, tournament logic, withdrawals and the 3D racing game still need to be implemented and tested.

## 1. Upload to GitHub
1. Create a GitHub repository named `furious-drive`.
2. Extract this ZIP.
3. Upload the contents of the `furious_drive_github` folder into the repository root.
4. Make sure `.env` or any real database password is NOT uploaded.

## 2. Deploy on Vercel
1. Import the GitHub repository into Vercel.
2. Framework preset: Next.js.
3. Add an Environment Variable:
   - Name: `DATABASE_URL`
   - Value: your Neon pooled connection string (keep it secret).
4. Deploy.

## 3. Test database connection
After deployment, visit:
`https://YOUR-VERCEL-DOMAIN/api/health`

A successful response contains `"ok": true`.

## 4. Create the initial database tables
1. Open your Neon project and its SQL Editor.
2. Open `db/schema.sql` from this repository.
3. Copy its contents into the Neon SQL Editor and run it.

## Security
- Never put `DATABASE_URL` in frontend code.
- Never commit `.env` or database credentials to GitHub.
- Do not let the browser directly update wallet balances.
- Wallet credits, redemption and withdrawals must be implemented with trusted server-side logic and transaction checks.
