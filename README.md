# ASCII Bouquet

A little bouquet made of text, JavaScript, and a few stars.

I originally made this as a gift for my girlfriend. Her favorite flowers were not in season, so I wanted to give her something that would stay in bloom anyway. I first saw the idea of a growing bouquet made of characters on social media, liked it, and started experimenting with my own version.

The result is a small animated wallpaper: flowers bloom on the screen, a starry sky appears, and the whole bouquet slowly turns.

## What it does

- Draws flowers out of ASCII characters
- Builds the bouquet through a blooming animation
- Adds a soft starry background after the flowers appear
- Lets the bouquet rotate gently
- Includes several bouquet styles
- Works as a Wallpaper Engine project

## Bouquet styles

- **Classic** - seven flowers
- **Romantic** - roses, carnations, and orchids
- **Spring** - tulips, lilies of the valley, and lilies
- **Night** - spider lilies, lilies, and orchids

You can switch between them through Wallpaper Engine or add your own by following [NEW_BOUQUET.md](NEW_BOUQUET.md).

## Wallpaper Engine settings

This project includes `project.json`, so it is ready to be used as a Wallpaper Engine wallpaper.

There are controls for:

- Bouquet style
- Rotation speed
- Bloom speed
- Character size
- Frames per second
- Replay bloom

To use it, add the project folder to Wallpaper Engine or open it as a local wallpaper project.

## Trying it locally

Open `index.html` in a browser, or start a small local server if you prefer:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

You can also choose a bouquet from the URL:

```text
http://localhost:8000/index.html?bouquet=romantic
```

The available bouquet names are `classic`, `romantic`, `spring`, and `night`.

## Preview

### Blooming

![The bouquet blooming and the starry sky appearing](assets/bloom-animation.gif)

### Bouquet styles

| Classic | Romantic |
| --- | --- |
| ![Classic bouquet](assets/classic-bouquet.png) | ![Romantic bouquet](assets/romantic-bouquet.png) |

| Spring | Night |
| --- | --- |
| ![Spring bouquet](assets/spring-bouquet.png) | ![Night bouquet](assets/night-bouquet.png) |

*Still captures from the wallpaper in action.*

## How it is put together

```text
index.html          The page that opens the canvas
project.json        Wallpaper Engine properties and project metadata
preview.png         The wallpaper preview
assets/             README screenshots and blooming GIF
css/style.css       Basic page and canvas styling
js/core.js          Shared settings, utilities, and color palettes
js/flowers.js       The procedural flower shapes
js/bouquet.js       Bouquet recipes and point-cloud assembly
js/renderer.js      Projection, stars, and canvas drawing
js/main.js          Animation timing and Wallpaper Engine controls
NEW_BOUQUET.md      A guide for creating another bouquet
```

## Built with

- HTML
- CSS
- Vanilla JavaScript
- The Canvas 2D API
- Wallpaper Engine

## License

MIT License

Copyright (c) 2026 Nyëvius

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
