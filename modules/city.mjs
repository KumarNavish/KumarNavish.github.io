// The measures of the areas of Boston, in units of the map (25 metres).
export const SIDE = 450 / 25.357; // a piece of 450 metres
export const STREET = [0, 5, 9, 12, 14.5, 18].map((m) => (m / 450) * SIDE); // drawn widths of the kinds of streets
