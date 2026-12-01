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
