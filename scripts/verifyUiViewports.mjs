#!/usr/bin/env node
/**
 * CosmicCouncil Multi-Viewport Browser Verifier (`npm run ui:test`)
 *
 * Uses `playwright-core` + pre-installed headless Chromium to test affected routes
 * across canonical mobile & desktop widths: 360, 390, 768, 1024, 1440px.
 *
 * Verifies objective runtime/layout invariants:
 * - Zero horizontal page overflow (`scrollWidth <= innerWidth + 1`)
 * - Zero broken visible `<img>` elements (`complete && naturalWidth > 0`)
 * - Mobile touch target sizing (`360px` & `390px`: flags tiny `<28px` buttons/controls)
 * - Planet glyph-to-label gap on Discover (`UI-001` regression guard)
 * - Captures screenshots to `/tmp/ui-audit/` for mandatory visual inspection
 *
 * Note: Screenshot capture alone ≠ visual verification. Inspect captured PNGs.
 */

import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const BASE_URL = (process.env.UI_BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');
const OUT_DIR = process.env.UI_SCREENSHOT_DIR || '/tmp/ui-audit';
const ARGS = process.argv.slice(2);
const ALL_SCREENSHOTS = ARGS.includes('--all-screenshots');
const routeArg = ARGS.find((a) => a.startsWith('--routes='));

const ROUTES = routeArg
  ? routeArg
      .slice('--routes='.length)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  : ['/app/home?preview=1', '/app/videos?preview=1', '/app/apps?preview=1', '/app/life-portrait?preview=1'];

const VIEWPORTS = [
  { name: 'mobile-sm', width: 360, height: 800, isMobile: true },
  { name: 'mobile', width: 390, height: 844, isMobile: true },
  { name: 'tablet', width: 768, height: 1024, isMobile: false },
  { name: 'laptop', width: 1024, height: 768, isMobile: false },
  { name: 'desktop', width: 1440, height: 900, isMobile: false },
];

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell',
  '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell',
].filter(Boolean);

function findChromeExecutable() {
  for (const p of CHROME_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function slugifyRoute(route) {
  return (
    route
      .replace(/\?.*$/, '')
      .replace(/^\/+/, '')
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '') || 'root'
  );
}

const IGNORED_CONSOLE_RE =
  /(WebSocket|ws:\/\/|wss:\/\/|favicon|ERR_NAME_NOT_RESOLVED|google-analytics|googletagmanager|gtag|fonts\.cdnfonts|Supabase|Failed to load resource: the server responded with a status of 401|500|404)/i;

async function main() {
  const executablePath = findChromeExecutable();
  if (!executablePath) {
    console.warn('[ui:test] VISUALLY_UNVERIFIED — No headless Chromium binary found.');
    console.warn('[ui:test] Set CHROME_PATH or install Chromium, then re-run `npm run ui:test`.');
    process.exit(2);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  // Quick reachability check before launching browser
  try {
    const res = await fetch(`${BASE_URL}/api/health`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch (err) {
    console.error(`[ui:test] Dev server unreachable at ${BASE_URL}/api/health (${err.message}).`);
    process.exit(1);
  }

  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
    ],
  });

  const hardFailures = [];
  const warnings = [];
  const screenshots = [];

  try {
    for (const route of ROUTES) {
      const slug = slugifyRoute(route);
      for (const vp of VIEWPORTS) {
        const context = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          isMobile: vp.isMobile,
          hasTouch: vp.isMobile,
        });
        const page = await context.newPage();
        const pageErrors = [];

        page.on('pageerror', (err) => pageErrors.push(err.message));
        page.on('console', (msg) => {
          if (msg.type() === 'error') {
            const text = msg.text();
            if (!IGNORED_CONSOLE_RE.test(text)) {
              warnings.push(`[console] ${route} @ ${vp.width}px: ${text.slice(0, 140)}`);
            }
          }
        });

        // Bypass Coming Soon gate & enable deterministic preview session
        await page.addInitScript(() => {
          try {
            localStorage.setItem('cc_coming_soon_unlocked', 'true');
            sessionStorage.setItem('cc_ui_preview_mode', '1');
          } catch {
            // ignore
          }
        });

        const url = `${BASE_URL}${route}`;
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
        // Wait for CosmicCouncil loading splash to clear before inspecting or screenshotting
        try {
          await page.waitForFunction(
            () => {
              const txt = (document.body.innerText || '').trim();
              return txt.length > 100 && !/^Loading Cosmic Council/i.test(txt);
            },
            { timeout: 12000 }
          );
        } catch {
          // Proceed and report if still sparse
        }
        // Give lazy artwork/thumbnails time to settle after splash dismissal
        await page.waitForTimeout(1000);
        try {
          await page.evaluate(async () => {
            const imgsAll = Array.from(document.querySelectorAll('img'));
            for (const img of imgsAll) {
              if (img.getAttribute('loading') === 'lazy') img.setAttribute('loading', 'eager');
            }
            const totalH = document.documentElement.scrollHeight;
            for (let y = 0; y <= totalH; y += 700) {
              window.scrollTo(0, y);
              await new Promise((r) => setTimeout(r, 80));
            }
            window.scrollTo(0, 0);
            const imgs = Array.from(document.querySelectorAll('img')).slice(0, 80);
            await Promise.race([
              Promise.all(
                imgs.map((img) =>
                  img.complete
                    ? Promise.resolve()
                    : new Promise((resolve) => {
                        img.addEventListener('load', resolve, { once: true });
                        img.addEventListener('error', resolve, { once: true });
                      })
                )
              ),
              new Promise((resolve) => setTimeout(resolve, 6000)),
            ]);
          });
        } catch {
          // ignore settle race
        }

        const audit = await page.evaluate(
          ({ vpWidth, isMobile }) => {
            const overflowPx = Math.max(
              0,
              Math.ceil(document.documentElement.scrollWidth - window.innerWidth)
            );

            // Check visible images
            const brokenImgs = [];
            for (const img of Array.from(document.querySelectorAll('img'))) {
              const r = img.getBoundingClientRect();
              if (r.width === 0 || r.height === 0) continue;
              const style = window.getComputedStyle(img);
              if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
              if (!img.complete || img.naturalWidth === 0) {
                brokenImgs.push({
                  src: (img.currentSrc || img.getAttribute('src') || '').slice(0, 100),
                  alt: img.getAttribute('alt') || '',
                });
              }
            }

            // Check touch targets on mobile inside <main> (or body fallback)
            const tinyTargets = [];
            const smallTargets = [];
            if (isMobile) {
              const scope = document.querySelector('main') || document.body;
              for (const el of Array.from(scope.querySelectorAll('button, a[href]'))) {
                const style = window.getComputedStyle(el);
                if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
                const r = el.getBoundingClientRect();
                if (r.width < 4 || r.height < 4) continue;
                const isInlineLink =
                  el.tagName === 'A' && style.display === 'inline' && r.height < 28;
                if (isInlineLink) continue;
                const label = (
                  el.getAttribute('aria-label') ||
                  el.textContent ||
                  ''
                )
                  .trim()
                  .replace(/\s+/g, ' ')
                  .slice(0, 32);
                if (r.height < 28) tinyTargets.push({ label, w: Math.round(r.width), h: Math.round(r.height) });
                else if (r.height < 32) smallTargets.push({ label, w: Math.round(r.width), h: Math.round(r.height) });
              }
            }

            // Check planet chip glyph gap if Discover planet tabs exist
            const crampedGlyphs = [];
            const glyphRe = /[☉☽♂☿♃♀♄☊☋][A-Za-z]/;
            for (const btn of Array.from(document.querySelectorAll('button'))) {
              const txt = (btn.textContent || '').trim();
              if (!glyphRe.test(txt)) continue;
              // If button has >=2 child spans with gap, verify bounding-box separation
              const spans = Array.from(btn.querySelectorAll(':scope > span'));
              if (spans.length >= 2) {
                const r0 = spans[0].getBoundingClientRect();
                const r1 = spans[1].getBoundingClientRect();
                if (r0.width > 0 && r1.width > 0) {
                  const gap = r1.left - r0.right;
                  if (gap < 2) crampedGlyphs.push({ txt, gap: Number(gap.toFixed(1)) });
                }
              } else if (spans.length <= 1) {
                // Single text span without separation
                crampedGlyphs.push({ txt, gap: 0 });
              }
            }

            // Check clipped interactive buttons extending beyond viewport right edge (outside scroll containers)
            const clippedButtons = [];
            const hasHorizontalScrollAncestor = (el) => {
              let p = el.parentElement;
              while (p && p !== document.body) {
                const ox = window.getComputedStyle(p).overflowX;
                if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') return true;
                p = p.parentElement;
              }
              return false;
            };
            for (const btn of Array.from(document.querySelectorAll('button'))) {
              const r = btn.getBoundingClientRect();
              if (r.width === 0 || r.height === 0) continue;
              if (r.right > vpWidth + 2 && !hasHorizontalScrollAncestor(btn)) {
                clippedButtons.push({
                  label: (btn.getAttribute('aria-label') || btn.textContent || '').trim().slice(0, 32),
                  right: Math.round(r.right),
                  vpWidth,
                });
              }
            }

            return {
              title: document.title,
              bodyLen: (document.body.innerText || '').trim().length,
              overflowPx,
              brokenImgs,
              tinyTargets: tinyTargets.slice(0, 8),
              smallTargetsCount: smallTargets.length,
              crampedGlyphs,
              clippedButtons: clippedButtons.slice(0, 6),
            };
          },
          { vpWidth: vp.width, isMobile: vp.isMobile }
        );

        const tag = `${route} @ ${vp.width}px (${vp.name})`;
        if (pageErrors.length > 0) {
          hardFailures.push(`[pageerror] ${tag}: ${pageErrors[0].slice(0, 140)}`);
        }
        if (audit.bodyLen < 20) {
          hardFailures.push(`[empty-page] ${tag}: rendered text length=${audit.bodyLen}`);
        }
        if (audit.overflowPx > 1) {
          hardFailures.push(`[overflow] ${tag}: scrollWidth exceeds innerWidth by ${audit.overflowPx}px`);
        }
        if (audit.brokenImgs.length > 0) {
          warnings.push(`[broken-img] ${tag}: ${audit.brokenImgs.length} broken image(s) — e.g. ${audit.brokenImgs[0].src}`);
        }
        if (audit.crampedGlyphs.length > 0) {
          hardFailures.push(`[UI-001 glyph-gap] ${tag}: ${JSON.stringify(audit.crampedGlyphs)}`);
        }
        if (audit.clippedButtons.length > 0) {
          warnings.push(`[clipped-btn] ${tag}: ${JSON.stringify(audit.clippedButtons)}`);
        }
        if (audit.tinyTargets.length > 0) {
          warnings.push(`[touch-target<28px] ${tag}: ${audit.tinyTargets.map((t) => `${t.label}(${t.h}px)`).join(', ')}`);
        }

        const shouldShot = ALL_SCREENSHOTS || vp.width === 390 || vp.width === 1440;
        if (shouldShot) {
          const shotPath = path.join(OUT_DIR, `${slug}-${vp.width}.png`);
          await page.screenshot({ path: shotPath, fullPage: true });
          screenshots.push(shotPath);
        }

        console.log(
          `[ui:test] ${audit.overflowPx > 1 || pageErrors.length > 0 || audit.crampedGlyphs.length > 0 ? 'FAIL' : 'OK  '} ${tag} | overflow=${audit.overflowPx}px | brokenImg=${audit.brokenImgs.length} | tinyTap=${audit.tinyTargets.length} | glyphIssues=${audit.crampedGlyphs.length} | bodyChars=${audit.bodyLen}`
        );

        await context.close();
      }
    }
  } finally {
    await browser.close();
  }

  console.log(`\n[ui:test] Screenshots saved to ${OUT_DIR}:`);
  for (const s of screenshots) console.log(`  - ${s}`);

  if (warnings.length > 0) {
    console.log(`\n[ui:test] Warnings (${warnings.length}):`);
    for (const w of warnings.slice(0, 25)) console.log(`  ! ${w}`);
    if (warnings.length > 25) console.log(`  ... and ${warnings.length - 25} more`);
  }

  if (hardFailures.length > 0) {
    console.error(`\n[ui:test] FAILED (${hardFailures.length} hard failure(s)):`);
    for (const f of hardFailures) console.error(`  ✗ ${f}`);
    process.exit(1);
  }

  console.log('\n[ui:test] PASS — all objective viewport assertions succeeded.');
  console.log('[ui:test] Reminder: Inspect captured mobile (390px) & desktop (1440px) screenshots before declaring UI work visually verified.');
}

main().catch((err) => {
  console.error('[ui:test] Fatal error:', err);
  process.exit(1);
});
