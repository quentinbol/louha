/**
 * Series colours, always taken in this order. Checked for colour blindness between neighbours;
 * several are too light to carry meaning alone, so every chart also has a legend and a table.
 */
export const seriesColor = (index: number) => `var(--chart-${index + 1})`;
