# Archived Landing Pages

`Home22` and `Home23` are disabled from live routes (`/home22`, `/home23`), while **`HomePage 33` is currently mounted live at `/home33`** (and linked in the top menu as `Home33`) for side-by-side comparison against the redesigned homepage.

- **Home22 (`components/archive/Home22Archived.tsx` -> `components/NewLandingPage.tsx`)**
- **Home23 (`components/archive/Home23Archived.tsx` -> `components/landing/ModernLandingPage.tsx` & `components/landing/sections/*`)**
- **HomePage 33 (`components/archive/Home33Archived.tsx` -> `components/archive/home33/HomePage33.tsx`, `PlatformShowcaseSection.tsx`, `platformShowcaseData.ts`)** — frozen self-contained snapshot of the landing page (`Home22CopyLandingPage`) and its 18-tab showcase taken before the 34-tab USP-led showcase redesign.

To revive any archived page in `App.tsx`, uncomment the corresponding import and add a route targeting `/home22`, `/home23`, or `/home33` (or `/archive/home-33`).
