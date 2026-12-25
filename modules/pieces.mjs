/* The four things on the photograph of the home page (data/home/table.webp, for an upright window phone.webp; made by scripts/desk-shot.mjs). All in hundredths
 * of its width and height. */
/** Where the short film of a thing lies over the wide picture: left, top, width, height. */
export const PIECES = {
  memory: [73, 41, 13, 14],
  distillation: [17.5, 48, 10, 15],
  drift: [58.5, 50, 26, 21],
  majority: [24.5, 69, 15.5, 17],
};
/** For each: what of the picture belongs to it, wide and tall (corners x y, one after the other); where the light lies on it, middle and half its size; and
 * where its question stands. */
export const THINGS = {
  memory: {
    wide: '46 28 70 30 94 44 91 61 64 53 40 48 41 38', tall: '18 5 58 10 98 20 88 44 50 37 5 32 8 18',
    light: [67, 44, 30, 22], says: [60, 21],
  },
  distillation: {
    wide: '1 40 39 38 34 68 4 69 2 52', tall: '0 38 48 38 55 46 48 57 8 58 0 46',
    light: [20, 54, 23, 20], says: [4.8, 91],
  },
  majority: {
    wide: '28 66 46 64 56 69 55 83 47 88 27 89', tall: '12 62 44 62 46 78 30 86 14 85',
    light: [42, 77, 18, 16], says: [27, 91],
  },
  drift: {
    wide: '61 60 71 56 80 56 92 62 97 77 90 88 68 89 57 80 57 70', tall: '50 60 68 54 88 60 99 72 82 86 54 84 47 70',
    light: [77, 73, 23, 20], says: [57, 91],
  },
}; // prettier-ignore
