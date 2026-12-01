# Peluso Group Hub: handover

## What it is
The staff home page for Peluso Group. It links to every internal tool (Work Allocation, Insurance Dashboard, Job Map and others) and has a page per team, with Day and Night modes.

## Where it lives
- **Hosting:** Cloudflare Pages, project `peluso-group-hub` (peluso-group-hub.pages.dev), connected to GitHub repo `alli-ui/peluso-hub`, in the Cloudflare account "Alli@pelusogroup.com.au's Account".
- **Admins:** alli@pelusogroup.com.au and dante@pelusogroup.com.au (both Super Administrators).
- **Who can sign in:** Cloudflare Access (Zero Trust) with Google sign-in, for the mastermenders.com, pelusogroup.com.au and pelusobuildinggroup.com accounts. Free up to 50 users. The company had 34 users as of December 2026.
- **The tools** still run as Google Apps Script web apps. The hub only links to them.

## Files
| File | What it does |
|---|---|
| `hub-config.js` | **The one to edit.** Tool links, the management list and company updates. |
| `index.html` | Home |
| `construction.html` | Construction Team page |
| `insurance.html` | Insurance Team page |
| `management.html` | Management page (locked to management in Cloudflare Access) |
| `org-chart.html` | Org chart (placeholder) |
| `hub.css` / `hub.js` | The look, the Day/Night switch and the shared header. No need to touch these. |
| `assets/` | Peluso Group logos and the P mark |

## Common jobs
- **Any change (links, updates, pages):** edit the file in GitHub (alli-ui/peluso-hub) and save ("Commit"). Cloudflare puts it live within about a minute. Or ask Claude to make the change. It saves to GitHub the same way.
- **Add or change a link:** `hub-config.js` → `links`.
- **Post a company update:** `hub-config.js` → `updates`.
- **Someone joins or leaves management:** change their email in two places: the `management` list in `hub-config.js` (this shows or hides the tab), and the Cloudflare Access policy for `/management` (this is the actual lock).
- **New staff:** nothing to do. Anyone with a work Google account can sign in.
- **Undo a change:** Cloudflare → Workers & Pages → peluso-group-hub → Deployments → pick an earlier one → Rollback.

## Taking it over
1. Get added as a member of the Cloudflare account by Alli or Dante (Manage Account → Members → Invite, then click **Create policy** before **Invite members**).
2. Get access to the GitHub repo alli-ui/peluso-hub (repo Settings → Collaborators), or move the repo to a company GitHub organisation.
3. Edit files in GitHub. Every saved change goes live automatically.

## Peluso Group Dashboard (dashboard.html)
**What it is:** the claims/jobs dashboard (Overview and To do), inside the hub. Staff tick items Done or Waiting on as they fix them in WorkGuru.

**How it works**
1. The **Peluso Job Map** Apps Script (Google, owned by alli@pelusogroup.com.au) reads WorkGuru every 15 minutes, like before. The WorkGuru API key stays there.
2. After each refresh, `cdPushToHub_` in `ClaimsData.gs` sends the jobs to `/api/dash/ingest` on the hub. It signs in with the Cloudflare Access service token **"Dashboard feed (Apps Script)"**, stored in the script's Script properties (`HUB_URL`, `CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET`).
3. The hub keeps the data, ticks and feedback in the Workers KV storage **peluso-hub-dashboard** (bound as `HUB`, production only). Dollar figures are stripped before saving.
4. `functions/api/dash/[fn].js` serves the page data and saves ticks. It checks every request's Cloudflare Access sign-in (`ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` in Pages → Settings → Variables).
5. Each refresh also copies new ticks to the **Fix log** tab and feedback to the **Feedback** tab of the "Insurance Dashboard Feed" sheet (OPERATIONS drive).

**Who is in which department:** the **Teams** tab of that sheet (WorkGuru name → Insurance / Construction / Other). Changes show at the next refresh.

**If the dashboard says it's out of date:** in the Apps Script project, check Script properties for `CLAIMS_HUB_ERROR`. If the service token was deleted or expired, make a new one (Zero Trust → Access controls → Service credentials), paste its ID and secret into the Script properties, and add it to the "Dashboard feed (Apps Script)" policy.

**Taking it over:** you need the Apps Script project (Google), the Cloudflare account (Zero Trust + Pages) and this GitHub repo.
