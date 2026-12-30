# Day Bar

A finite-capacity day planner. You cannot plan more hours than you have.
No account and no backend. Data stays in this browser.

## Run

Needs Node 22.22.3+ or 24.15+.

```bash
npm install
npm start       # http://localhost:4200
npm test
npm run build   # output: dist/daybar/browser
```

Commit `package-lock.json` after the first install.

## Deploy: Render Static Site

| Field | Value |
| --- | --- |
| Root Directory | `daybar` if the app is in a subfolder, otherwise empty |
| Build Command | `npm ci && npm run build` |
| Publish Directory | `dist/daybar/browser` |
| Environment variable | `NODE_VERSION` = `24.15.0` |
| Redirects/Rewrites | Source `/*`, Destination `/index.html`, Action `Rewrite` |

## Check on your phone

1. Pick hours, add a task, and reload. It is still there.
2. Fill the bar and add one more. The Swap Sheet opens.
3. Mark a task done. Free time does not change.
4. Move a task to Overflow and back.
5. Try light and dark mode.
6. Open `/anything`. The app loads, not a 404.
