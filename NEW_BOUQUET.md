# Creating a New Bouquet

## 1. Add the recipe

Open `js/bouquet.js` and add a new entry to `Bq.recipes`.

```js
sunrise: {
  seed: 57,
  order: ['rose', 'tulip', 'lily'],
  dome: 0.75,
  scale: 1,
  leaves: 10,
  gypsophile: 24,
  alt: ['rose'],
  palette: null,
  glow: [70, 34, 20],
},
```

Recipe fields:

- `seed`: Deterministic random seed. Use a unique number.
- `order`: Flower types from the center toward the outside.
- `dome`: Flower arrangement dome angle in radians.
- `scale`: Overall flower scale.
- `sizes`: Optional per-flower scale overrides, for example `{ spider: 0.8 }`.
- `leaves`: Number of decorative leaves.
- `gypsophile`: Number of baby's-breath clusters.
- `alt`: Flower types that alternate between two variants.
- `palette`: Optional object that replaces palette tint indices. Use `null` for the default palette.
- `glow`: RGB halo color behind the bouquet.

## 2. Add the Wallpaper Engine option

Add an option to `general.properties.bouquet.options` in `project.json`:

```json
{
  "label": "Sunrise (rose, tulip, lily)",
  "value": "sunrise"
}
```

The `value` must match the recipe key exactly.

## 3. Add a new flower type only when needed

To create a completely new flower shape:

1. Create a drawing function in `js/flowers.js`.
2. Register it in `Bq.flowers` with a default size and upright orientation.
3. Use the flower key in a recipe's `order` array.

Example:

```js
function daisy(flower, variant) {
  // Add petals, a center, and any details here.
}

Bq.flowers.daisy = {
  fn: daisy,
  size: 1.1,
  upright: false,
};
```

## 4. Customize colors

Palette tint indices are defined in `js/core.js`. A recipe can override individual indices:

```js
palette: {
  0: [230, 40, 60],
  5: [255, 210, 90],
  11: [70, 150, 80],
},
```

Use `[red, green, blue]` values from `0` to `255`.

## 5. Test the bouquet

Open `index.html` with the bouquet query parameter:

```text
index.html?bouquet=sunrise
```

For a fixed test frame, also provide a time and optional angle:

```text
index.html?bouquet=sunrise&still=14&angle=1.2
```
