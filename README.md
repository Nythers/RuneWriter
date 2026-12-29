# RuneWriter — Vercel-ready static app

This project packages the existing RuneWriter Font Studio as a static site for Vercel.

## Deploy with Vercel

1. Extract this ZIP.
2. Put the `runewriter-vercel` folder in a GitHub repository.
3. In Vercel, choose **Add New → Project** and import that repository.
4. Framework Preset: **Other**.
5. Build Command: leave empty.
6. Output Directory: `public`.
7. Deploy.

No build step or environment variables are required.

## Current behavior and data

The editor runs in the visitor's browser. Custom fonts and stamp images are loaded locally in the browser and are not uploaded to a server. PDF/PNG export remains client-side. This version does not include accounts, cloud document storage, autosave across devices, or a Rust API.

## Private access note

The app itself has no RuneWriter login or registration. However, a deployed website is public unless a hosting-layer access gate is enabled. Do not treat an unprotected Vercel URL as private. Configure Vercel Deployment Protection if your plan/settings support the required production protection, or put an external access gateway in front of the site. Verify that both the site and any future API routes are protected.

## Next milestone

After the static site is deployed, add persistent document storage and asset storage only if needed. Keep those services separate from the browser-only editor so the first deployment stays simple.
