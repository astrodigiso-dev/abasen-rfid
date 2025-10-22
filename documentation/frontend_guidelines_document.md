# Frontend Guideline Document: abasen-rfid

This document outlines the architecture, design principles, technologies, and best practices for the `abasen-rfid` frontend. It is written in everyday language to help any team member—technical or not—understand how the frontend is organized, why certain choices were made, and how to work with or extend this codebase.

## 1. Frontend Architecture

### 1.1 Overview
- Framework: Next.js 14 App Router
- UI Library: React
- Styling: Tailwind CSS (utility-first) + custom CSS variables
- Components: shadcn/ui (built on Radix UI) + custom components
- Language: TypeScript
- Animations: Framer Motion
- Notifications: Sonner

### 1.2 How It Fits Together
1. **App Router** (file-based): Each folder in `app/` maps to a URL. Layouts and pages live together, promoting clear structure.
2. **Global Providers**: The root layout wraps the app in providers (Clerk for auth, TanStack Query for data fetching) so state is available everywhere.
3. **Component Layer**: UI pieces live under `components/` and are reused across pages. Custom hooks under `hooks/` encapsulate logic like toast notifications or detecting mobile devices.
4. **Utility Layer**: Shared functions and service connectors (Supabase, Stripe, OpenAI) live under `utils/` and `lib/`.

### 1.3 Scalability, Maintainability, Performance
- **Scalability**: File-based routing and clear folder structure let you add features without confusion. Modular utilities and services make it easy to plug in new integrations (e.g., a new payment provider). 
- **Maintainability**: TypeScript ensures type safety. ESLint and Prettier enforce consistent code style. Copying `shadcn/ui` components into the repo gives full control over styling and updates.
- **Performance**: Next.js offers SSR/SSG/ISR/CSR. TanStack Query caches and batches requests. Tailwind’s JIT builds only the CSS you use. Framer Motion animations are optimized. 

## 2. Design Principles

1. **Usability**: Interfaces are intuitive, with clear buttons and forms. Toasts and loading states signal progress or errors.
2. **Accessibility (a11y)**: shadcn/ui components follow WAI-ARIA standards. Semantic HTML and keyboard navigation are supported.
3. **Responsiveness**: Mobile-first design using Tailwind’s responsive utilities (`sm:`, `md:`, `lg:`). Custom hook `use-mobile` adjusts behavior on small screens.
4. **Consistency**: Shared components and a unified style guide keep look and feel uniform across pages.
5. **Performance-First**: Prioritize fast initial loads (SSR/SSG), smooth interactions (lazy loading, code splitting), and efficient data fetching.

## 3. Styling and Theming

### 3.1 Styling Approach
- Utility-first with **Tailwind CSS**. Custom classes are composed via the `cn()` helper for conditional styling.
- Global styles in `app/globals.css` include Tailwind directives and custom CSS variables for theming.
- No BEM/SMACSS – Tailwind’s class names keep styles close to markup.

### 3.2 Theming
- Theme values (colors, spacing) are defined in `tailwind.config.ts` and exposed as CSS variables. You can switch themes by updating these variables at the `:root` or via a layout provider.

### 3.3 Visual Style
- **Design Style**: Modern, flat design with subtle depth (shadows on cards, soft rounded corners).
- **Color Palette:**
  • Primary: #6366F1 (indigo-500)
  • Secondary: #EC4899 (pink-500)
  • Accent: #10B981 (emerald-500)
  • Neutral: #F3F4F6 (gray-100), #1F2937 (gray-800)
  • Error: #EF4444 (red-500)
  • Success: #22C55E (green-500)

### 3.4 Typography
- **Font Family**: Inter (sans-serif) for a clean, modern look.
- **Font Weights**: 400 (normal), 600 (semi-bold), 700 (bold) for headings and calls to action.
- **Line Heights & Sizing**: Use Tailwind’s `text-sm` to `text-2xl` scale for consistent rhythm.

## 4. Component Structure

### 4.1 Organization
- `components/providers/`: Context providers (`ClerkProvider`, `QueryProvider`).
- `components/ui/`: Base UI components from shadcn/ui, customized locally (buttons, dialogs, cards).
- `components/`: App-specific pieces (hero sections, headers).

### 4.2 Reusability and Ownership
- Components are small and focused—one responsibility each.
- By copying shadcn/ui into the repo, you avoid external dependency issues and can fully customize each component.
- Use `props` to pass data and callback functions—keep components stateless where possible.

## 5. State Management

- **Server State**: Managed by **TanStack React Query**. Queries and mutations live alongside components or in custom hooks. QueryProvider at the root enables caching, background refetching, and optimistic updates.
- **Client State**: Use React Context sparingly (e.g., theme toggles) or local component state for ephemeral UI states (like form inputs).
- **Auth State**: Handled by Clerk. The `ClerkProvider` exposes `user` and `session` throughout the app.

## 6. Routing and Navigation

- **Routing Engine**: Next.js App Router (file and folder based).
- **Pages**: Defined as `page.tsx` files within `app/`. Nested folders create nested routes and layouts.
- **Layouts**: `layout.tsx` files wrap child routes, sharing headers, footers, or context providers.
- **Dynamic Routes**: Use `[param]/` folder names for parameters (e.g., `app/dashboard/[id]/page.tsx`).
- **Linking**: Use `next/link` for internal navigation; custom active-link highlighting can be added via `usePathname()`.

## 7. Performance Optimization

1. **SSR & SSG**: Choose server-side vs. static generation per page based on data freshness needs.
2. **Code Splitting & Lazy Loading**: Use `next/dynamic` for heavy components or charts. Defer non-critical UI until after load.
3. **Image Optimization**: Use `next/image` for responsive, optimized images and built-in lazy loading.
4. **Caching**: TanStack Query’s caching plus stale-while-revalidate patterns for snappy UI.
5. **Asset Optimization**: Tailwind JIT keeps CSS bundle small; only include the classes you use.
6. **Bundle Analysis**: Integrate `@next/bundle-analyzer` to spot large dependencies and trim where possible.

## 8. Testing and Quality Assurance

### 8.1 Unit & Integration Tests
- **Jest** (or **Vitest**) for unit tests: utilities in `lib/`, custom hooks, pure components.
- **React Testing Library** for component rendering and user-interaction tests.
- **Supertest** for Next.js API routes, especially the Stripe webhook endpoint.

### 8.2 End-to-End (E2E) Tests
- **Playwright** (or **Cypress**) to simulate real user flows: sign-up, payment flow, dashboard interactions.

### 8.3 Linters and Formatters
- **ESLint** with Next.js and React plugins for code quality and catching errors early.
- **Prettier** for consistent formatting across the team.

### 8.4 Accessibility Testing
- **axe-core** or **jest-axe** for automated a11y checks in unit tests.
- Manual reviews using browser devtools and Lighthouse audits.

## 9. Conclusion and Summary

This guideline document has walked you through:
- The **frontend architecture** built on Next.js 14, React, and TypeScript.  
- **Design principles** prioritizing usability, accessibility, and responsiveness.  
- Our **styling approach** using Tailwind CSS and a modern, flat design with a clear color palette and typography.  
- A **component-based structure** that encourages reusability and ownership.  
- **State management** via TanStack React Query and Clerk for auth.  
- **Routing** powered by the Next.js App Router’s file-system model.  
- **Performance strategies** like SSR/SSG, code splitting, and optimized assets.  
- A **testing and QA** plan covering unit, integration, E2E, and accessibility tests.

By following these guidelines, developers can extend `abasen-rfid` confidently, maintaining consistency, performance, and high quality as the project grows. If you have questions or want to propose improvements, please refer to this document as a single source of truth for all frontend-related decisions.