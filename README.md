# Bechedaw.com — Client

Frontend web application for **Bechedaw.com**, a community buy-and-sell marketplace for pre-owned goods.

## Live URLs
- **Client:** https://bechedawcom.vercel.app
- **Server API:** https://bechedaw-server-phi.vercel.app/api/v1

## Purpose
Bechedaw.com enables community members to safely buy and sell pre-owned items with role-based access control (Buyer, Seller, Admin), admin-moderated listings and seller approvals, Stripe test-mode payments, verified buyer reviews, MongoDB aggregation analytics, and an AI shopping assistant.

## Key Features
- **Public Marketplace:** Dynamic homepage (hero, featured listings, popular categories, how it works, benefits, testimonials), category browsing, listing details with image gallery & tabs, About and Contact pages.
- **Search, Filter, Sort & Pagination:** Backend-powered listing discovery across keywords, category, condition, price range, location, and sorting.
- **Authentication & Authorization:** Email/password and Google OAuth via BetterAuth + MongoDB Adapter + JWT verification (`role`: `user`, `seller`, `admin`) with refresh-safe protected routes.
- **Buyer Dashboard (`/dashboard/user`):** Spending analytics, orders & order timeline, Stripe checkout / Pay Now, cancel unpaid pending orders, mark shipped orders delivered, printable receipts, delivered-order reviews, wishlist management, Become a Seller application, and profile settings with device image upload.
- **Seller Dashboard (`/dashboard/seller`):** Approval gate for pending/rejected sellers, revenue & rating analytics, multi-image listing CRUD (ImgBB device uploads), sales shipment flow (`confirmed` → `shipped` → `delivered`), buyer purchases tab, and shop profile settings.
- **Admin Dashboard (`/dashboard/admin`):** Platform aggregation analytics, user management (view, ban/unban), seller applications & seller management (approve/reject/ban), listing moderation & featuring, category CRUD with delete protection, orders, Stripe transactions & refunds, review moderation, and profile settings.
- **Payments (Stripe Test Mode):** Checkout sessions created and verified server-side; success and cancel confirmation pages.
- **Bechedaw Assistant (AI):** Floating shopping guide powered by Google Gemini using safe public listing/category context with clickable listing recommendations.

## Test Credentials
Fill in active demo credentials before final submission (keep real passwords out of public git commits):
- **Admin:** `<admin-email>` / `<admin-password>`
- **Seller:** `<seller-email>` / `<seller-password>`
- **Buyer:** `<buyer-email>` / `<buyer-password>`

## Environment Variables (`.env.local`)
Configure these values locally and in Vercel (never commit `.env.local`):
- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_API_URL`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_IMGBB_API_KEY`
- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL`
- `MONGODB_URI`
- `MONGODB_DB_NAME`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`

## Scripts
```bash
npm install
npm run dev        # Start Next.js dev server
npm run typecheck  # Run TypeScript check
npm run build      # Create production build
npm run start      # Start production server
```

## npm Packages Used
- `next`, `react`, `react-dom`
- `better-auth`, `@better-auth/mongo-adapter`, `mongodb`
- `@fortawesome/fontawesome-svg-core`, `@fortawesome/free-brands-svg-icons`, `@fortawesome/free-regular-svg-icons`, `@fortawesome/free-solid-svg-icons`, `@fortawesome/react-fontawesome`
- `clsx`, `tailwind-merge`, `lucide-react`, `motion`, `sonner`
- Dev: `typescript`, `tailwindcss`, `@tailwindcss/postcss`, `eslint`, `eslint-config-next`, `@types/node`, `@types/react`, `@types/react-dom`
