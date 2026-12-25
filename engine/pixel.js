// Native pixel scenes author artwork in grid cells, then draw type in full resolution.
export const PIXEL_SIZE = 15;
export function pixelArtwork(g, draw) {
  g.save();
  try {
    g.scale(PIXEL_SIZE, PIXEL_SIZE);
    draw((x, y, w, h, color) => {
      g.fillStyle = color;
      g.fillRect(x, y, w, h);
    });
  } finally {
    g.restore();
  }
}
