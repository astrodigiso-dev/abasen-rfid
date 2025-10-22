# Backend Structure Document for abasen-rfid

## 1. Backend Architecture

Our backend is built as a set of serverless functions and managed services that talk to each other in a clear, modular way. Here’s how it all fits together:

- **Next.js 14 App Router**: Acts as the core framework. We use it to handle page rendering, server-side logic, and API routes in one place. It supports both server and client components out of the box.
- **Serverless Functions (API Routes)**: All custom backend logic—especially anything that interacts with Stripe or Supabase admin APIs—runs in Next.js API routes. These functions are stateless and spin up only when needed.
- **Managed Services**:
  - **Clerk** for user authentication and session management.
  - **Supabase** as our primary database and real-time backend.
  - **Stripe** for payment and subscription handling.
- **Design Patterns**:
  - **Separation of Concerns**: UI code lives in `app/` and `components/`, service utilities in `utils/stripe`, `utils/supabase`, etc.
  - **Service Wrappers**: We wrap third-party SDKs in small utility modules to centralize configuration and error handling.

This setup scales automatically (serverless functions grow with demand), remains maintainable (clear file structure and modular utilities), and delivers good performance (via edge deployments and caching).

## 2. Database Management

### Technologies
- PostgreSQL (via Supabase)
- Real-time subscriptions (built into Supabase)
- Row-Level Security (RLS) for data privacy

### How Data Is Handled
- **Structure**: We store our application data in a PostgreSQL schema managed by Supabase.
- **Access**:
  - **Client-Side**: Users fetch their own data through Supabase’s JavaScript client, which enforces RLS policies.
  - **Server-Side**: Admin actions (e.g., updating subscription status on a webhook) use a privileged Supabase client that bypasses RLS.
- **Real-Time**: Components can subscribe to changes in key tables, so the UI updates automatically when data changes.
- **Backups & Migrations**: Supabase handles automated daily backups. We keep schema changes under version control in the `supabase/migrations` folder.

## 3. Database Schema

We use an SQL database (PostgreSQL) with the following main tables:

### users
- **id**: UUID — Primary key, unique identifier for each user.
- **email**: Text — User’s email address.
- **full_name**: Text — Optional display name.
- **clerk_id**: Text — Reference to the Clerk user ID.
- **created_at**: Timestamp — When the user record was created.

### subscriptions
- **id**: UUID — Primary key.
- **user_id**: UUID — Foreign key referencing `users.id`.
- **stripe_customer_id**: Text — Links to Stripe’s customer object.
- **stripe_subscription_id**: Text — Links to Stripe’s subscription object.
- **stripe_price_id**: Text — Links to the Stripe pricing tier.
- **status**: Text — E.g., `active`, `canceled`, `past_due`.
- **start_date**: Timestamp — When the subscription started.
- **end_date**: Timestamp — When the subscription will end or cancel date.
- **created_at**: Timestamp — Record creation time.
- **updated_at**: Timestamp — Last update time.

### SQL Definition (PostgreSQL)
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  clerk_id TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  stripe_customer_id TEXT NOT NULL,
  stripe_subscription_id TEXT NOT NULL,
  stripe_price_id TEXT NOT NULL,
  status TEXT NOT NULL,
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```  

Other tables (products, prices, etc.) can be added as needed following a similar pattern.

## 4. API Design and Endpoints

We follow a RESTful approach via Next.js API routes. Key endpoints include:

- **POST /api/webhooks**
  - Purpose: Receive and verify Stripe webhook events.
  - Workflow:
    1. Verify the Stripe signature header.
    2. Parse event types (e.g., `invoice.payment_succeeded`, `customer.subscription.deleted`).
    3. Call server-side utilities to sync the event data into Supabase.
  - Security: Uses Stripe’s secret signing key and verifies payloads before acting.

- **(Optional) POST /api/subscriptions/create**
  - Purpose: Create or retrieve a Stripe customer and start a new subscription.
  - Workflow: Uses utility functions to talk to Stripe, then returns a client-only URL or session.

- **(Optional) POST /api/openai/chat**
  - Purpose: Proxy requests to the OpenAI API for AI-powered features.
  - Workflow: Takes user input, forwards to OpenAI, returns the generated response.

Every endpoint is wrapped in a small handler that:
1. Parses and validates input.
2. Calls the appropriate service utility.
3. Returns a consistent JSON structure with `success`, `data`, and `error` keys.

## 5. Hosting Solutions

- **Next.js / API Routes**: Deployed on Vercel (or any serverless platform). Benefits:
  - **Global Edge Network**: Low latency worldwide.
  - **Auto Scaling**: Serverless functions scale up/down with traffic.
  - **Easy CI/CD**: Push to Git, automatic builds, and rollbacks.

- **Supabase**: Fully managed PostgreSQL with built-in real-time and auth. Benefits:
  - No DBA overhead.
  - Automated backups and updates.
  - Built-in monitoring and logs.

- **Stripe & Clerk**: SaaS platforms. Benefits:
  - High availability SLA.
  - PCI compliance (for Stripe).
  - Pre-built UI and security best practices.

## 6. Infrastructure Components

- **Load Balancer**: Implicitly provided by Vercel’s edge network, distributing requests to serverless instances.
- **CDN**: Static assets (images, CSS, JS bundles) are served via Vercel’s global CDN for fast delivery.
- **Caching**:
  - **Client-Side**: TanStack Query caches API responses in memory for fast UI updates.
  - **Edge Caching**: Static routes get TTL caching at the CDN layer.
- **Database Connection Pooling**: Handled internally by Supabase to efficiently manage connections.
- **Real-Time Channels**: Supabase’s real-time engine keeps live UI updates without manual WebSocket management.

## 7. Security Measures

- **Authentication & Authorization**:
  - **Clerk** issues secure JSON Web Tokens (JWTs).
  - Supabase RLS ensures users only see their own data.
- **Data Encryption**:
  - All traffic over HTTPS/TLS.
  - Supabase encrypts data at rest and in transit.
- **Secret Management**:
  - Environment variables store API keys (e.g., `STRIPE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CLERK_SECRET_KEY`).
  - No secrets are checked into version control.
- **Webhook Verification**:
  - Stripe signatures validated on each incoming event.
- **Dependency Monitoring**:
  - ESLint and automated tooling alert on known vulnerabilities.

## 8. Monitoring and Maintenance

- **Logging**:
  - Serverless function logs available in Vercel dashboard.
  - Supabase logs for database queries and errors.
- **Error Tracking**:
  - Integrate a service like Sentry to catch uncaught exceptions and promise rejections.
- **Performance Monitoring**:
  - Vercel Analytics for response times and traffic patterns.
  - Supabase usage dashboard for slow queries.
- **Maintenance**:
  - Automated Supabase backups and nightly migrations.
  - Scheduled dependency updates and security audits.
  - Routine review of RLS policies and subscription status logic.

## 9. Conclusion and Overall Backend Summary

The `abasen-rfid` backend is a cleanly structured, fully serverless solution leveraging industry-standard services: Next.js for routing and serverless logic, Supabase for data persistence and real-time features, Clerk for authentication, and Stripe for payment handling. Components are clearly separated into:

- **API Routes** for server-side work.
- **Service Utilities** for Stripe, Supabase, and optional AI.
- **Database Schema** that supports user and subscription data.
- **Infrastructure** that auto-scales and serves content via a global CDN.

Together, these pieces create a scalable, maintainable, and cost-effective backend that accelerates SaaS development and meets modern application demands.