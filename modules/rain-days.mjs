/* What the page of the weather learns from, and where its runs begin: 14 real days of Seattle (data/weather.json, NOAA). No browser needed. */
export const WEEKS = 14, // the days it learns from
  KEPT = 24,
  DAY = '2014-04-27'; // the morning after them
/** Did it rain on each of these days? */
export const wetDays = ({ from, wet }) => {
  const day = Math.round((Date.parse(DAY) - Date.parse(from)) / 864e5);
  return [...wet.slice(day - WEEKS, day)].map(Number);
};
/** Where the crowd starts, [middle, spread]: first, and for the second time. */
export const START = [-1, 1.5],
  AGAIN = [2, 1.7];
export const EARLY = 50; // after so many rounds the film asks
