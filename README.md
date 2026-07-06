# Toybox Lane — Static Toy Catalog

A fully static toy **catalog / brochure** site (no cart, no checkout, no accounts).
Built with HTML5, CSS3, vanilla JavaScript, and Bootstrap 5. Works by simply
uploading the files — no backend, database, or build step required.

## Deploying to GitHub Pages

1. Create a new GitHub repository (public).
2. Upload every file/folder in this project, keeping the same structure:
   ```
   index.html
   catalog.html
   details.html
   admin.html
   css/style.css
   js/app.js
   js/catalog.js
   js/details.js
   js/admin.js
   data/toys.json
   images/...
   ```
3. In the repo, go to **Settings → Pages**, set the source to the `main`
   branch (root), and save.
4. GitHub will publish your site at `https://<username>.github.io/<repo>/`.

That's it — no server, database, or environment variables needed.

## Editing toy data

There are two ways to update the catalog:

**A. Edit `data/toys.json` directly** (recommended for permanent changes)
Open the file, add/edit/remove toy objects following the existing shape,
commit, and push. GitHub Pages will redeploy automatically.

**B. Use the built-in Admin page** (`admin.html`)
- Not linked in the main navigation — reach it via the small "Staff Access"
  link in the footer, or by going directly to `/admin.html`.
- Demo access code: `toybox2026` (this is a soft gate for casual visitors
  only — it is **not** real security, since the code lives in `js/admin.js`
  which anyone can view. Don't store sensitive data in this catalog.)
- Add, edit, or delete toys, adjust price/stock/description, and upload a
  local image (stored as a preview only, inside this browser).
- All admin edits save to this browser's **LocalStorage** and preview
  instantly on the live-looking storefront pages in that same browser.
- Click **Export JSON** to download an updated `toys.json`. Replace the
  file in `data/toys.json` in your repository and push — that's how the
  change becomes visible to every visitor.
- **Reset to Published** discards local edits and reloads the committed
  `data/toys.json`.

## File structure

```
index.html      Home page — hero, featured toys, categories, new arrivals
catalog.html    Full catalog with search, filters, and sorting
details.html    Single toy details + related toys
admin.html      Hidden admin dashboard (LocalStorage-backed CRUD)
css/style.css   Design system (tokens, components, responsive rules)
js/app.js       Shared utilities: data loading, navbar, search, footer, home rendering
js/catalog.js   Catalog page filtering/sorting/search logic
js/details.js   Details page rendering + related toys
js/admin.js     Admin CRUD, image upload preview, JSON export
data/toys.json  Toy catalog data (source of truth for the storefront)
images/         Toy artwork (original SVG illustrations, no external assets)
```

## Notes

- All toy imagery is original, locally-generated SVG art — nothing is
  fetched from external image services, so the site works fully offline
  once loaded and has no third-party image licensing concerns.
- Bootstrap 5, Bootstrap Icons, and Google Fonts are loaded from public
  CDNs; everything else is self-contained.
