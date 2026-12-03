# V5.1.1 — Admin routing hotfix

The production URL /admin can serve admin/index.html without a trailing slash. Relative admin.css, config.js and admin.js then resolve at the domain root instead of /admin/. The Vercel build anchors the three dependency paths to /admin/ while retaining portable source paths for GitHub Pages. Cache versions bumped. New Playwright smoke test against actual dist/ output serves directory indexes at both URLs and verifies login, CSS and scripts, including query URLs. Database, auth permissions and public storefront unchanged. No paid resources.
