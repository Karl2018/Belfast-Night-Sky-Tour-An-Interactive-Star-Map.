# Tonight's sky planetarium

An interactive planetarium with a guided tour of tonight's sky. It opens over Belfast; choose another city, coordinates or date under "Place and date".

## Run it

The page loads its star data with `fetch`, so it needs a web server rather than opening the file directly:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. It has no build step, so it also works as is on GitHub Pages.

## Files

- `index.html`: page and styles
- `app.js`: sky maths, drawing, controls and tour logic
- `tour.js`: tour stops and their text
- `stars.json`, `constellations.json`, `deepsky.json`, `milkyway.jpg`: sky data
- `astronomy.browser.min.js`: Astronomy Engine, for Sun, Moon and planet positions

Sources and licences are in `CREDITS.txt`.
