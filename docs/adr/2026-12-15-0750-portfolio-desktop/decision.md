# Portfolio desktop and mobile design

- **Status** Approved for local implementation on 2026-12-15. Charlie explicitly accepted Island Atlas v2.1 for desktop and mobile and asked for the startup optimization. No push or deployment.
- **Created** 2026-12-15T07:50:12Z
- **Base** `main` at `c8cc74c66991437ac534457a701a447e412dfd73`. Charlie chose this base and requested local implementation only after approval, without tickets or a worktree.

## Problem

A hiring visitor should see who John Charlie is, what he builds, and a public example on their first screen. The map and character give the site a personal identity worth retaining. A desktop walkthrough of the deployed portfolio found that these priorities compete with three fixed columns.

- At 1440 × 900 the 907 × 605 illustration sits inside a 907 × 832 map column. The extra height becomes two dark bands. The profile leaves 180 pixels for the name and the role wraps across three lines.
- At 1366 × 768 Selected Work places the first public case study at y=733, after four project categories. The page reaches 855 pixels in height and the social links wrap.
- At 1920 × 1080 the map still has more than 100 pixels of spare height on each side vertically. Large buttons cover landmark details, the character overlaps the selected label, and the sidebar repeats generic descriptions.
- The header, profile and journal repeat the introduction. The caption explains how the frontend works. Replace this with clear actions and let the art explain the journey.
- On a 390 × 844 phone viewport the original homepage is 6,205 pixels tall. The primary action starts at y=1,234 and the thesis link at y=3,834. Small horizontal navigation hides some destinations. The initial Atlas mock shows the full thesis link by y=417.

These are observations of the current interface and a design hypothesis, not user research.

## Decisions and alternatives

- Charlie requested both desktop and mobile and chose the Atlas composition over the scrolling Field Guide. Retain the original island and personal character, large name and role, journal, clear primary action, direct award link, résumé and contact. Keep the selected work summaries anonymous and the public case study separate. Preserve the seven homepage fragments and all five contact methods.
- Charlie rejected the airship and asked for motion in the landscape itself, particularly flowing water and waving flags. Keep the foreground clear. Pin fabric at each pole and run currents through the rivers, under the existing stone bridge and down the waterfall. Spend the animation budget on the journey, with quieter movement in the background. Do not replace the ship with another flying object.
- The first mock animated the character on a straight interpolation between independent landing positions. The dotted curves and markers were specified separately. At Work the drawn route ended at (778, 215), while the feet stopped near (757, 387) in the 1536 × 1024 illustration. A new trip between two remote stops still lit a path from Home. Resolve the whole path, trail, character and arrival marker from a common route in map coordinates. A selection must not wait for walking to finish.
- Island Atlas v2.1 retains the introduction and public case study above the map on phones. After a choice, the island moves below the masthead and the selected text follows it. The seven stops remain visible on the map and in the mobile menu. The chosen destination, link state, hash and copy update together. The foot marker then follows the illuminated trail, including the stone bridge between Skills and Side quests. The buildings activate the same links as their labels. Water responds to taps inside the riverbanks.

The earlier [portfolio decision](../2026-09-01-1211-portfolio-revamp/decision.md) still governs content, disclosure, identity, artwork and discovery. This proposal changes composition, labels, mobile navigation and motion. The separate Vercel migration is outside this design. No publication or deployment is authorized.

## Architecture contract

Material module-shape change. The static Next.js page owns the seven chapters and links. Keep the existing public content and stable fragments. Navigation owns selection, native focus, screen reader announcements and browser history. Keep the route geometry and character in the same map coordinate system. The animation layer consumes the current destination, motion preference and visibility. It owns the journey clock, atmospheric effects, initialization and cleanup. Navigation and all text must remain usable if rendering is unavailable. Reuse the original map, sprite, shield, contact glyphs, résumé and public work route. No shared service, tracking or data model migration is required.

Use one destination table for link placement and route endpoints. A trip supplies the trail, duration and position, including when a new selection interrupts a walk. Keep per-frame positions outside React rendering. Load the atmospheric effects independently of selection. The scene exposes drawing, water interaction and cleanup. Keep pixel masks, buffers and cloth geometry inside the renderer. Split initialization into short, cancellable steps that yield to the browser. Use the browser scheduler when present and a timer fallback elsewhere. Keep the artwork as a static fallback. Release listeners and stop stale work on unmount. No new application-wide state or preparatory refactor is required.

The prototype uses Three.js 0.180.0 for route and river curves, five moving flag meshes, camera projection and normals for lighting. The supplied illustration stays two-dimensional. Canvas draws the water, flag faces, spray, windows and fireflies. The island requires no WebGL context. A single motion control stops the loop. The static image, headings, links and summaries remain available when the enhancements cannot run.

## Applicable Impeccable UX baseline

- **User-facing**. The proposed full homepage includes the masthead, primary actions, identity, world, navigation, project discovery, destination copy, social links and small-screen layouts. The Next.js layout, metadata, search discovery, résumé, analytics and thesis detail page remain real and outside this redesign.
- The first screen should communicate the person's name, professional role and one direct public case study without a game tutorial. Do not add confidential screenshots, unverified metrics, made-up proficiency levels or employer detail routes.
- Keep semantic links and visible keyboard focus. Selection must immediately present readable content and preserve useful direct links. Do not require a pointer, dragging or completion of an animation. Give touch targets adequate space. Keep text readable against the art.
- Navigation should work with and without the scene. Reduced motion should show the final location immediately. A motion control must stop continuous effects. A new destination can interrupt a walk from its current position. Resume only when visible. Avoid a permanently busy graphics loop when motion is paused.
- In the eventual app preserve the complete server-rendered reading path without JavaScript. The interactive comparison demonstrates the enhancement. There is no new form, authentication flow or private data state.
- Retain the navy background, gold interactions, Fraunces display typography, DM Sans body and IBM Plex Mono labels. The original shield, avatar and painted island are the visual anchors. Map links must be named, have visible focus, include a current-location state and offer at least a 44 × 44 CSS pixel target. Keep labels distinct from feet, adjacent labels and the footer. Use one accessible name and alias heading on Home. Do not rely on motion, color or hover alone for navigation.

## UI / Visual review plan

The controller inspects the full homepage at `/` using the Codex in-app browser only. Exercise navigation, public thesis discovery, contact, keyboard, motion controls, static fallback and narrow layouts. Compare Home and Selected Work at 1440 × 900 and 390 × 844, plus the open mobile menu at 390 × 844. Include the masthead, map, journal, controls and footer as rendered. Preserve the root layout, language, providers, existing discovery and analytics. The thesis page and PDF are outside the frame. The size switcher is a local review aid. Record the implementation verdict with the final source and rendered evidence. Keep new comparison captures in ignored working storage.

## Testing and verification

- The v2.1 preview was exercised only in the Codex in-app browser on macOS. Home passed 11 viewport sizes from 320 × 568 to 1920 × 1080, with no horizontal overflow or missing fonts. Direct links showed the right chapter and character at all seven destinations across six sizes. The largest measured ground-marker error was 0.013 CSS pixels. All 42 full routes and 1,764 interrupted scenarios reached the correct endpoint in the local geometry test.
- Browser checks exercised the mobile menu, Work link, artwork clicks, water taps, keyboard navigation, redirects during a walk, Back and Forward, Pause and Play, and two script-free layouts. River, sea, waterfall, spray and both sets of flags changed while active. The sampled banks, castle and bridge stayed still. All sampled regions stopped changing when paused. A browser console error involving MutationObserver also occurred on an empty frame with no scripts. The standalone page logged no errors in the check.
- The standalone HTML includes embedded fonts and artwork. Its size is 865,018 bytes uncompressed, 524,051 bytes with Brotli quality 6 and 561,886 bytes with gzip level 6. JavaScript takes 93,512 bytes minified or 28,190 with Brotli. The earlier airship script took 52,808 compressed bytes. The original map alone is 248,442 bytes. These are offline compression results, not deployed page transfer sizes.
- Across 105 effects updates per viewport the initial samples averaged 1.60 ms at desktop width and 1.20 ms at phone width, near 24 updates per second on the same Mac. These timings measure the animation drawing code. They exclude browser compositing, physical phone performance and framework overhead. In a separate experiment yielding between setup steps reduced the largest synchronous block from 143.8 to 27.5 ms at phone width and 85.8 to 8.3 ms at desktop width, with 156 more Brotli bytes. Total preparation took about 7–10 ms longer. Prefer this scheduling for implementation and remeasure in a production build.
- Local evidence and asset hashes are in `.codex-work/visual-companion/airship-atlas/evidence/manifest-v2-1.json`. The candidate `site/island-atlas-v2-1.html` in that same scratch project has SHA-256 `f2779fdfddd63a6d451f61e3b163d045b06ff5c6874d9eaaeffe4336b99612af`. The separate startup experiment is outside the visual reference.

For implementation, check all route pairs and interruptions against the visible trail with a deterministic Node test. The controller runs lint, TypeScript, the production Next.js build, local HTTP and in-app browser checks. Inspect initial HTML and no-script reading order, hash entry, browser history, fast retargeting, keyboard focus, motion controls, animation startup and delivery size. Distinguish timing at phone width on macOS from tests on a phone. Preserve the static thesis, PDF, discovery and all contact targets. The local build is the acceptance target.

## Approved Visual Contract

**Normative.** On 2026-12-15 Charlie approved implementing the optimized Island Atlas v2.1 desktop and mobile homepage locally. The earlier design record still governs the public identity, privacy, assets and discovery outside this replacement. The HTML below is the exact standalone reference, with the CSS, art, icons, licenses and fonts embedded. The only change requested after viewing it was to split the animation setup into shorter tasks. The earlier airship, other candidates, timing experiments and review controls are excluded.

- **Coverage** Full route `/`. Reproduce the complete rendered surface 1:1, including identity, typography, layout, chapter copy, controls, map, landmarks, character, navigation, social links, footer and responsive placement. Use the accepted stills below for side-by-side comparison at the stated content sizes in the Codex in-app browser on macOS. Compare animated elements by their placement and behavior across time.
- **Style source** Map the embedded CSS to the homepage scope. Preserve ink `#061425`, paper `#fff7e6`, gold `#f3cc7f`, muted `#bdccd9`, Fraunces variable normal and italic for display, DM Sans variable for body and IBM Plex Mono 500 for labels. Use the same embedded Latin font cuts and the existing shield, island and avatar in `public/images/`. Preserve the exact spacing, weight, scale, masks, strokes, icon forms and controls at each breakpoint.
- **Inherited shell** Keep static rendering, English language, metadata, analytics, structured data and real routes. The reference omits deployment infrastructure, the separate thesis detail view, the résumé PDF contents and nonvisual framework integration. Keep them intact. Resolve site links against the running site. No visual deviations are authorized. Internal scheduling, asset delivery and React implementation may differ while preserving appearance and interactions.

The immutable files in `artifacts/` have these SHA-256 digests.

| File | SHA-256 |
| --- | --- |
| [island-atlas-v2-1.html](artifacts/island-atlas-v2-1.html) | `f2779fdfddd63a6d451f61e3b163d045b06ff5c6874d9eaaeffe4336b99612af` |
| [Home, 1440 × 900](artifacts/atlas-v2-1-home-1440x900.jpg) | `c91e6f3ecc3c6e879c400a78786cde6667a52a240072be65616eece6c7da1272` |
| [Home, 390 × 844](artifacts/atlas-v2-1-home-390x844.jpg) | `0caa29580a56cc8b95954dd50cbc02c721cf6dbd250f6a8cc0e10c5f5ef220ac` |
| [Selected Work, 1440 × 900](artifacts/atlas-v2-1-selected-work-1440x900.jpg) | `8bcb7cc89aec68e096604474c4c874769c202718c0cff99218c812148baae578` |
| [Selected Work, 390 × 844](artifacts/atlas-v2-1-selected-work-390x844.jpg) | `c5ecafa0d86131947018786aa3ac0738af3f9955c7875889abda489e009ac244` |
| [Mobile menu, 390 × 844](artifacts/atlas-v2-1-menu-390x844.jpg) | `502da3273845a369586e2775c80500d7866a304efb7acc930c8303e92e7096af` |

## Open questions

None for local implementation. Publication remains outside this authorization.

## Wayfinder logo addendum, 2026-12-15

**Normative for the personal mark only.** Charlie selected the first option in the JC logo comparison and requested it everywhere the logo appears, including the tab icon. Wayfinder is the turquoise J inside a gold crescent C with a four-point star. This selection supersedes the earlier shield requirement for the masthead and site icons. All other Island Atlas decisions and the local-only delivery scope remain in effect.

- **Reference** Choose Wayfinder in the saved comparison or open it with `?mark=wayfinder`. The embedded transparent 1,254 × 1,254 PNG has SHA-256 `2fe320ebb858f85ece37b8ac259ccf0b03205e46215983aef761c9c8abdac828`. The other candidates, comparison controls and static preview behavior are outside the contract.
- **Coverage** Match the Home masthead 1:1 at 1440 × 900 and 390 × 844 in the Codex in-app browser. Keep the same mark through chapter changes and the mobile menu. Preserve the proportions, colors, transparency, and spacing beside the Fraunces 600 Razyrick wordmark. The image remains decorative. The existing header dimensions, typography, navy background, links, page content, map, player and controls stay in place.
- **Icon delivery** Export the same artwork at the existing Next.js icon sizes, including 16, 32 and 48 pixels inside the ICO, a 256-pixel PNG and a 180-pixel Apple icon. Use the existing site-wide metadata on every route. No new script, dependency or service is needed.
- **Verification** The controller compares both mastheads to the approved stills, checks route metadata against the actual served icon files and verifies all embedded sizes. The full source comparison stays in this decision bundle and is excluded from the site payload.

| Reference | SHA-256 |
| --- | --- |
| [JC comparison v1](artifacts/jc-marks-v1.html) | `22785c41dca9464de8f0e30d7cddacbe8ecd0282df8569f2b7476764b124a0dd` |
| [Wayfinder, 1440 × 900](artifacts/wayfinder-v1-home-1440x900.jpg) | `fd760ed6fe696183973ae9510423c506e18e597b9ad9a4a2d155fe0ce423d075` |
| [Wayfinder, 390 × 844](artifacts/wayfinder-v1-home-390x844.jpg) | `e80171afba276b869c9da1708f3fef2d0bc533f4ea32e98e864785dfd51df841` |

## Citadel logo selection, 2026-12-15

**Normative for the personal mark.** Charlie replaced the Wayfinder selection with Citadel throughout the portfolio. Use the pixel-art castle shield with gold and turquoise initials from the same JC comparison v1 above (`?mark=citadel`). The embedded 1,254 × 1,254 transparent PNG has SHA-256 `f736efd3fab4f7124efd8b83663a6a8ddc68c47360916edbf0cbb0f485b63e9c`. Only Citadel is approved for the current implementation.

The preceding masthead coverage, layout, colors, typography, accessible link, icon sizes, and local verification plan still apply. Use these Citadel references for the 1:1 visual comparison in the Codex in-app browser. The existing public logo URL must also serve Citadel. The comparison controls and unselected designs remain outside the shipped site.

| Reference | SHA-256 |
| --- | --- |
| [Citadel, 1440 × 900](artifacts/citadel-v1-home-1440x900.jpg) | `cd1008562e2de720fd2871f14215d9524e0bd5a9024b11ee5be116dd28ad74ac` |
| [Citadel, 390 × 844](artifacts/citadel-v1-home-390x844.jpg) | `4a62762357c4f348435e8dbc88069f93d87afb13c5099f8cc9209e7c95b8522f` |
