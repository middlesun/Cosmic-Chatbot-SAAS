# Archived Landing Pages

Both `Home22` and `Home23` have been disabled from live routes (`/home22`, `/home23`) and removed from top navigation, while keeping their complete source code preserved intact so either can be revived immediately.

- **Home22 (`components/archive/Home22Archived.tsx` -> `components/NewLandingPage.tsx`)**
- **Home23 (`components/archive/Home23Archived.tsx` -> `components/landing/ModernLandingPage.tsx` & `components/landing/sections/*`)**

To revive either page in `App.tsx`, uncomment the corresponding import and route block targeting `/home22` or `/home23` (or `/archive/home22` / `/archive/home23`).
