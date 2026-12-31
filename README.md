# Ria Thompson — portfolio and Chroma

A small static portfolio and a mobile-first color play tool inspired by [Tibi’s color wheel](https://tibi.com/pages/the-color-wheel). Chroma lets me explore combinations and proportions around pieces I already own. It uses native browser controls and custom touch interactions without a framework or build step.

## Run locally

From the project directory:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/` for the portfolio or `http://localhost:8000/chroma/` for Chroma.

## Structure

- `index.html`, `style.css`, `home.js`: portfolio layout, wordmark, navigation and link interactions.
- `project-previews.js`: intentional full-row hover and keyboard focus for desktop inline project previews (hidden on touch).
- `chroma/index.html`, `chroma/style.css`: Chroma interface and responsive styles.
- `chroma/palette.js`: pure color and proportion calculations.
- `chroma/app.js`: renders rings and palette; handles shade editing, drag-and-drop and resizing.
- `chroma/nav.js`: inline information panel and adaptive header contrast.
- `tests/palette.test.cjs`: regression coverage for palette limits, proportions, ordering and shade bounds.

## Check changes

```sh
node --test tests/*.test.cjs
node --check chroma/app.js
node --check chroma/nav.js
node --check home.js
node --check project-previews.js
```

Before releasing, check narrow and wide viewports, keyboard and pointer interaction, mobile long-press, and header contrast over dark colors. Haptic feedback depends on the browser and device.

Keep iterations local. Batch approved changes into a single GitHub Pages release, then verify the live deployment.
