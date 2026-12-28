import { blades as paths } from "../../../src/config/mark.ts";

/** Each blade of the mark cut out of the full drawing, with its own box. */
const cut = (path: string, x: number, y: number, width: number, height: number) => ({ path, width, height, box: `${x} ${y} ${width} ${height}` });
export const blades = {
  stem: cut(paths.stem, 2, 44, 232, 484),
  upper: cut(paths.upper, 261, 1, 355, 352),
  lower: cut(paths.lower, 260, 379, 356, 358),
};
export type BladeName = keyof typeof blades;
