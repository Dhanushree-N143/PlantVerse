# PlantVerse

A responsive multi-page demo site (Login, Home, Plants, Care Guide, Community,
About) built with plain HTML5, CSS3, and JavaScript.

## Running it

Don't just double-click `index.html`. Some browsers — Firefox in particular —
block `localStorage` on pages opened directly from disk (`file://...`), which
this site relies on for login sessions, favourites, and community posts. If
you open it that way you'll see a banner at the top of the page warning that
storage is blocked, and logging in won't "stick" between pages.

Instead, serve the folder over `http://localhost` with any of these:

**Python (already on most machines):**
```
cd plantverse
python3 -m http.server 8000
```
Then open `http://localhost:8000` in your browser.

**Node.js:**
```
npx http-server plantverse -p 8000
```

**VS Code:** install the "Live Server" extension, right-click `index.html`,
and choose "Open with Live Server."

Any of these give every page the same `http://localhost` origin, so
`localStorage` — and therefore login state, favourites, and posts — persists
correctly as you move between pages.

## Structure

```
plantverse/
  index.html         Login / Register
  home.html           Home
  plants.html         Plant catalogue with search + filters
  care-guide.html      Plant detail, canvas growth simulator, geolocation
  community.html       Community feed
  about.html           About
  css/style.css        Shared stylesheet
  js/data.js            Plant catalogue data
  js/main.js             All interactive logic
  assets/               Photos, video, audio
```
