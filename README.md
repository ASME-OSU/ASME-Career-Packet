# ASME at Ohio State Career Packet

An interactive professional-development guide for Ohio State engineering students. The packet covers resumes, LinkedIn, interviewing, career fairs, networking, internships, offer evaluation, graduate school, and reusable outreach templates.

## Live guide

[Open the Career Packet](https://asme-osu.github.io/ASME-Career-Packet/)

## Features

- Grouped, searchable navigation across 21 career-preparation sections
- Side chapter list on screens 1400px and wider: highlights the current chapter, lists its sub-sections, and can be hidden to a slim bar
- Reading progress: chapters are checked off after about 15 seconds in a chapter once its end is on screen, or with **Mark as read** in each chapter footer; shown in the side list and the chapter menus; **Reset** next to the count (or **Reset chapters read** in the phone menu) clears it
- **What brings you here?** (top of the page): pick a goal (and, optionally, a year) to get an ordered list of chapters to read, a **Continue** link to the next unread one, and red dots on those chapters in every menu
- **Next on your path**: at the end of each chapter on a student's path, a link to the next unread chapter on that path
- **Phones**: comparison tables stack into one card per row, and the chat and back-to-top buttons step aside while scrolling down
- Keyboard-friendly search with highlighted results and recent searches
- Personalized, date-based preparation plans for fairs, interviews, searches, and offer decisions, including a timed 30-minute plan when a fair is tomorrow and separate after-event steps; goals with a date link straight to the planner
- Elevator-pitch builder with local persistence
- Locally saved STAR interview-story bank with text and JSON exports
- Expandable, editable, and copyable STAR stories for rehearsal
- Configurable AI interviewer prompts: four interview focuses, coaching or realistic feedback, adjustable question counts, and copy fallback
- Responsive visual guides for application strategy, resume structure, STAR answers, and offer evaluation
- Comparison of up to four offers by pre-tax value after rent and weighted qualitative fit
- Locally saved preparation checklists, each with its own count and reset
- Focused print/PDF options for one section, checklists, templates, or STAR stories
- Shareable links for every section
- Downloadable resume, project-portfolio, and application-tracker templates
- Resume template with section rules and education → skills → experience → projects → organizations order
- Expandable freshman, sophomore, junior, and senior resume examples, with GPA guidance (list it at 3.3 or higher) and a note on what changed from the year before
- Complete JSON backup and restore for all saved tools
- Compact Gearly chat with packet-grounded answers, local chapter citations, follow-up questions, and offline support
- Installable offline web app support

## Content additions

Application strategy, student support and scam awareness, a worked beam interview example, responsible AI practice, portfolio permissions, full-time offer questions, recruiting calendars for internships, full-time jobs and grad school, references, phone/video screens and online assessments, referrals, a Handshake setup checklist, a first-week internship checklist, what a power day (final round) looks like, case interviews for consulting roles, an all-downloads list in Templates, a club "trifecta" (project team, major organization, identity group), a full-time pay and benefits explainer (base, sign-on, 401(k) match, vesting, employee stock, title), and negotiation/acceptance/decline, referral, follow-up and reference-request templates complement the original 21 chapters.

The Technical Prep chapter also includes practice problems drawn from recent engineering interviews: nine logic questions (pancake scheduling, burnt-out bulb, pipe leak search, nut-and-bolt price, nine dots, two burning ropes, water jugs, ice cube in a glass, round manhole covers) and six technical-exam problems (production-line bottleneck, forming-strain ranking, rent-vs-buy break-even, stress–strain material selection, GD&T pass/fail from a CMM report, beam support reactions), listed in a problem index at the top of the set, each with a hint, a revealable answer, and diagrams. The downloadable Mechanical Engineering Technical Interview Field Guide and Fundamentals Workbook (`assets/guides/`) accompany them.

## Privacy

The site has no backend and does not upload form entries. Prep plans, pitch-builder entries, STAR stories, checklists, offer comparisons, recent searches, reading progress, and the chosen situation are stored in the current browser using `localStorage`. Resume summaries and job descriptions entered into the prompt generator remain on the page until the user copies the generated prompt into another service.

Gearly searches only the packet’s static teaching content. It does not read saved stories, offers, pitches, or form entries, and does not send questions to a remote AI service. Its last 24 messages and bounded topic context are kept in this tab’s `sessionStorage`; Reset clears them. Browser session restoration may retain session storage. Existing site analytics are separate from the assistant.

Gearly uses local passage retrieval, not a generative model: it quotes matching guidance and links to its source. It cannot review an uploaded resume, edit personal answers, or provide live job listings. When updating the packet, rerun the grounding tests so answers and anchors remain accurate. See [the implementation plan](docs/gearly-career-plan.md) and [QA report](docs/gearly-career-qa.md). The [stress review](docs/gearly-career-stress-qa.md) records routing fixes, long-session checks, and the broader question matrix.

Google Analytics receives named events from `assets/analytics.js`: chapters viewed (5 seconds near the top of the screen) and read, the goal and year picked in **What brings you here?**, downloads, copied templates and other tool buttons, practice-problem hints and answers, shared section links, and a count of Gearly questions. Nothing a student types is sent except the words of a search when they open a result. To label a new button or link, add `data-track="event_name"` and optionally `data-track-label="detail"`.

Clearing browser storage removes saved tool data. Use **Data & Backup → Export All Data** to move or preserve everything in one JSON file. The separate STAR-story text and JSON exports remain available for interview preparation.

## Editing the guide

Don't edit `index.html` directly. It is built from the files in `src/`:

| To change | Edit |
| --- | --- |
| A chapter's content | `src/chapters/NN-name.html`, for example `src/chapters/05-resume.html` |
| The top bar and chapter menu | `src/partials/nav.html` |
| The introduction at the top of the page | `src/partials/hero.html` |
| The print and backup dialogs | `src/partials/dialogs.html` |
| Shared drawing icons | `src/partials/icons.html` |
| The page frame, `<head>` and chapter order | `src/index.html` |
| Base styles | `assets/base.css` (then `assets/field-guide.css`, which loads after it) |
| Page behavior | `assets/app.js`; side chapter list, progress and situations in `assets/guide-nav.js` |

After editing anything in `src/`, rebuild and check:

```sh
npm run build
npm run validate
```

Commit `index.html` together with your `src/` changes; GitHub Pages serves the built file. The validator, and the GitHub check on every pull request, fail if `index.html` doesn't match `src/`.

When you change a CSS or JavaScript file, raise its `?v=` number in `src/index.html` and in `sw.js`, and change `CACHE_NAME` in `sw.js`, so returning visitors get the new version.

To add a chapter, create a file in `src/chapters/`, add an `<!-- @include chapters/your-file.html -->` line where it belongs in `src/index.html`, and add a link to it in `src/partials/nav.html`. The side chapter list builds itself from the page.

## Run locally

The packet is a static site. From the repository directory, start any local HTTP server, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

Opening `index.html` directly also works, although clipboard, installation, and offline behavior require an HTTP or HTTPS server.

## Validate changes

Run the dependency-free repository checks before committing:

```sh
npm run validate
```

For the complete browser test suite:

```sh
npm install
npx playwright install chromium
npm test
```

The validator checks that `index.html` matches `src/`, JavaScript syntax, that each chapter's `<div>` tags balance, duplicate IDs, section balance, internal navigation targets, label associations, current edition wording, external-link safety, the annual configuration, and offline assets. Playwright tests the key workflows in desktop and mobile Chromium. GitHub Actions runs both on pull requests and pushes to `main`.

## Updating the annual edition

Before each academic year:

1. Update `edition` in `config.js`.
2. Review the `compensation` object in `config.js` and replace the source, values, and reference year together.
3. Review the prep-plan tasks and offer-fit weights in `config.js`.
4. Recheck career-resource recommendations and template language in `src/chapters/`, then run `npm run build`.
5. Run `npm test` and manually review print/PDF output.

## Deployment

GitHub Pages publishes the repository root from the `main` branch. Changes merged into `main` are deployed automatically by GitHub's Pages workflow.

## Project structure

- `index.html` — the built page that GitHub Pages serves (do not edit by hand)
- `src/` — page source: `index.html` frame, one file per chapter in `src/chapters/`, shared pieces in `src/partials/`
- `scripts/build.mjs` — builds `index.html` from `src/`; `--check` confirms they match
- `assets/base.css`, `assets/field-guide.css` — styles
- `assets/app.js` — page behavior: menus, search, saved tools, printing, offline
- `assets/guide-nav.js` — side chapter list, reading progress, and Choose your situation. To list a block under its chapter in the side list, give it an `id` and a short `data-toc="Label"`. Edit `GOALS` and `YEARS` at the top to change the suggested reading order.
- `config.js` — annual edition, compensation references, prep plans, and offer-fit weights
- `manifest.webmanifest` and `sw.js` — installation and offline app shell
- `assets/` — local brand and app assets
- `assets/gearly/` — local packet answer engine, compact chat UI, and approved Gearly sprites
- `tests/` and `playwright.config.js` — desktop and mobile browser tests
- `scripts/validate.mjs` — dependency-free repository checks
- `.github/workflows/validate.yml` — automated validation
