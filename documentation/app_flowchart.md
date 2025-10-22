flowchart TD
  Start[User opens app]
  Start --> Auth[User authentication via Clerk]
  Auth --> CheckSub{Active subscription?}
  CheckSub -->|Yes| MainApp[Render main app dashboard]
  CheckSub -->|No| Pricing[Show pricing page]
  Pricing --> Subscribe[Initiate subscription]
  Subscribe --> CreateCust[Create or retrieve Stripe customer]
  CreateCust --> CreateSub[Create Stripe subscription]
  CreateSub --> WaitWeb[Await Stripe webhook]
  WaitWeb --> ProcessWeb[Process webhook event]
  ProcessWeb --> UpdateDB[Update subscription status in Supabase]
  UpdateDB --> MainApp
  MainApp --> FetchData[Fetch data from Supabase via React Query]
  FetchData --> Display[Display data in UI]
  MainApp --> Realtime[Listen for real time updates from Supabase]
  MainApp --> APIRoutes[Call Next js API routes]
  MainApp --> AI[Optional OpenAI API integration]