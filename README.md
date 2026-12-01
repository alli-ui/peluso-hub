# Peluso Group Hub: handover

## What it is
The staff home page for Peluso Group. It links to every internal tool (Work Allocation, Insurance Dashboard, Job Map and others) and has a page per team, with Day and Night modes.

## Where it lives
- **Hosting:** Cloudflare Pages, project `peluso-hub`, in the Cloudflare account "Alli@pelusogroup.com.au's Account".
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
- **Add or change a link:** open `hub-config.js`, paste the address between the quotes and save. Then in Cloudflare go to Workers & Pages → peluso-hub → Create deployment and upload the folder again.
- **Post a company update:** add a line to `updates` in `hub-config.js` and upload again.
- **Someone joins or leaves management:** change their email in two places: the `management` list in `hub-config.js` (this shows or hides the tab), and the Cloudflare Access policy for `/management` (this is the actual lock).
- **New staff:** nothing to do. Anyone with a work Google account can sign in.

## Taking it over
1. Get added as a member of the Cloudflare account by Alli or Dante (Manage Account → Members → Invite, then click **Create policy** before **Invite members**).
2. Download the latest folder: Workers & Pages → peluso-hub → Deployments → the latest one.
3. Edit `hub-config.js` and upload the folder again.
