# Chandrama Construction & Developers

A cinematic, scroll-driven marketing site for **Chandrama Construction & Developers** — premium builders based in Jalgaon, Maharashtra.

The experience opens with a moon-logo preloader, then a sticky hero where a 3D laptop lid opens on scroll, the camera dives into the screen, and the site continues inside that viewport. Further down: parallax storytelling, a horizontal project gallery, scroll-triggered counters, and an enquiry form with a live map.

## Stack

| Layer | Choice |
| --- | --- |
| Markup | Semantic HTML5, SVG icon sprite, JSON-LD business schema |
| Styling | Tailwind CSS 3 with a small design-token layer + hand-written section CSS |
| Motion | GSAP 3 + ScrollTrigger (scrub-driven timelines), Lenis smooth scroll |
| Build | Vite 8 |
| Media | H.264 MP4 + JPEG stills, graded from the reference footage |

## Design language

- **Palette** — deep navy `#0A1628`, gold `#C9A227`, ivory `#F5F5F0`, muted `#8A8A80`
- **Type** — Playfair Display (headlines), Inter (body)
- **Rhythm** — navy hero → ivory about → navy projects → near-black numbers → ivory contact → navy footer

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production bundle in dist/
npm run preview  # serve the built bundle
```

## Project structure

```
index.html                 # All markup: preloader, hero, sections, footer
src/
  main.js                  # GSAP timelines, Lenis, gallery, counters, menu, form
  style.css                # Tailwind entry (@tailwind directives)
  styles/
    base.css               # Tokens, typography, buttons, header, menu, footer
    hero.css               # Laptop 3D geometry, portal, HUD, hero copy
    sections.css           # About, projects, numbers, contact, form
    responsive.css         # Breakpoints + reduced-motion static layout
public/
  favicon.svg
  assets/                  # Optimised videos, posters and project stills
```

## Accessibility & fallbacks

- `prefers-reduced-motion` swaps the cinematic hero for a static poster and disables Lenis.
- Without JavaScript the page renders as a readable, fully scrollable document (`js-failed` fallback).
- Mobile uses native horizontal snap scrolling for the gallery instead of pins.
- Menu overlay traps focus, restores it on close, and closes on `Esc`.
- Form validates inline and shows a success state; no data leaves the browser yet.

## Before going live

1. **Connect the enquiry form** — `src/main.js` handles validation only. Point the submit handler at a real endpoint (Formspree, Resend, a serverless function, or the CRM of choice).
2. **Confirm contact details** — only the Google Maps address has been verified. Add the real phone, email and hours to `index.html` and the JSON-LD block.
3. **Swap placeholder project copy** — project names, locations and specs are editorial placeholders.
4. **Replace the stills** with final photography when available; keep the current aspect ratios to avoid layout shifts.
5. **Deploy** — `npm run build` emits a static `dist/`. Any static host works (Vercel, Netlify, Cloudflare Pages, GitHub Pages).

## Media

All video and image assets in `public/assets` were derived from the client's own reference footage and re-encoded for the web (H.264, ~1.9–6.4 MB) with matching poster frames.

## License

Site code and design © Chandrama Construction & Developers. Reference footage remains the property of its owner.
