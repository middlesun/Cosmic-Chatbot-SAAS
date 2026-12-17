# Implementation Plan: Life Portrait Observatory Gallery & Chart Breakdown Integration

This implementation plan locks in the agreed architectural upgrade to transform CosmicCouncil's personal exploration workspace into an illustrated ~38-card Observatory Gallery (**Life Portrait**), integrate **Chart Breakdown** (formerly Chart Insights) seamlessly, update navigation labels, and establish the quiet lock / upgrade modal experience.

---

## 1. Information Architecture & Navigation Updates

1. **Sidebar Renaming**:
   - Rename **Profiles** → **Birth Charts** (`/app/profiles`).
   - Rename / Retain **Chart Breakdown** (formerly Chart Insights) on the sidebar (`/app/chart-breakdown` or `/app/insights` redirecting to Life Portrait's breakdown section) as foundational, free deterministic analytics.

2. **Life Portrait Gallery Structure (`/app/life-portrait`)**:
   - **Chart Breakdown Section** (Free / Always Unlocked):
     - Birth Chart (Interactive Rashi / Navamsa viewer)
     - Key Highlights (Core triad, AK/AmK/DK, active Dasha)
     - Natural Strengths (Exalted, Vargottama, supportive Rajayogas)
     - Challenges (Friction points, mitigating factors)
     - Navamsa (D9) (Inner mirror, D1→D9 maturity)
     - Special Patterns (Dispositor chains, conjunction clusters)
   - **Life Domains & Core Experience Cards**:
     - Life, Identity & Self (Ascendant placement, Sun, Moon, Kendra, 1st House, core identity)
     - Health & Vitality
     - Relationships & Partnership
     - Career & Vocation
     - Wealth & Resources
     - Wellbeing & Inner World
     - Evolution & Karma
     - Hidden Strengths
     - Hidden Weaknesses
   - **The Nine Planets (9 Direct Cards)**:
     - Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu (each showing Sign, House, Nakshatra subtitle).
   - **Key Placements & Special Combinations**:
     - Atmakaraka (Soul Planet)
     - Amatyakaraka (Career Signifier)
     - Janma Nakshatra (Moon's Nakshatra & Pada deep dive)
     - Active Yogas (Top detected yoga cards)
     - Key Doshas / Friction Axes (If active)

---

## 2. Dedicated Reading Pages & UX Flow

1. **Routing**:
   - Dedicated reading route: `/app/life-portrait/read/:cardSlug` (or view modes).
2. **Header & Footer Navigation**:
   - Top masthead with crisp `← Back to Life Portrait` button, breadcrumb, and estimated reading time.
   - Editorial 4:3 artwork plate at the top.
   - Grounded narrative text (keeping Support S and Constraint C distinct).
   - Technical data & placements block collapsible at the bottom of planet/house cards.
   - Bottom navigation footer with prominent `← Back to Life Portrait` button plus previous/next sibling article navigation.

---

## 3. Quiet Lock UX & Entitlements

1. **Complimentary Sampler**:
   - Free out of the box: Birth Chart, Key Highlights, Chart Breakdown modules + 5–6 curated narrative readings (Life, Identity & Self, Moon, Top Yoga, Career anchor).
2. **Locked Cards**:
   - All other deep-dive cards display a refined, translucent lock icon badge in the corner.
   - Clicking any locked card opens an elegant editorial popup modal showing the full Life Portrait value proposition, included readings, user balance, and one primary Unlock CTA.

---

## 4. Visuals & Artwork System

- Cohesive 4:3 art plates for Life Domains, 9 Planets, Karakas, Yogas, and Doshas in the "Oura Warmth × Observatory Journal" style.
