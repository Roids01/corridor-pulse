# Hosting A Thousand Households yourself

`node build.mjs --standalone` writes `dist/a-thousand-households.html`: one complete page, about 2 MB, with
nothing else to upload. Rename it `index.html` and put it on any static host (GitHub Pages, Netlify,
Cloudflare Pages, an S3 bucket, a school web server).

## What works off Claude

- **Saved games and "Continue where you left off"** use the browser's own storage. They stay on that
  device and browser; private browsing may block them.
- **Feedback.** Open the file and edit the settings line near the top:

  ```html
  window.TH_CONFIG = { feedbackEmail: "you@example.com", feedbackForm: "https://forms.gle/..." };
  ```

  With an email address, the Feedback sheet offers **Email it** (opens the player's mail app with the
  answers filled in). With a form link, it offers **Open the feedback form** (copies the answers first so
  players can paste them). Leave both empty and players can still copy their answers or save them as a file.
- **Downloads** (term cards, feedback files) use the browser's normal download.

## What only works inside Claude

- The private feedback inbox and the automatic record of finished terms, which use the artifact's
  shared storage. Off Claude, use the email or form setting instead.

## Fonts

The page loads its fonts from Google Fonts. If the host blocks outside requests, it falls back to system
fonts and still works.
