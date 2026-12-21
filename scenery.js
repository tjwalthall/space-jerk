// Build the distant clouds and foam once at sprite resolution, independent of frame rate.
function randomSource(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const random = randomSource(90210);
const texture = Float32Array.from({length: 256 * 256}, random);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);

function noise(x, y) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = smooth(x - i);
  const v = smooth(y - j);
  const left = i & 255;
  const right = (i + 1) & 255;
  const top = (j & 255) * 256;
  const bottom = ((j + 1) & 255) * 256;
  return mix(
    mix(texture[top + left], texture[top + right], u),
    mix(texture[bottom + left], texture[bottom + right], u),
    v
  );
}

function vapor(x, y) {
  let value = 0;
  let amplitude = .54;
  for (let octave = 0; octave < 6; octave++) {
    value += amplitude * (noise(x, y) - .5);
    const nextX = x * 1.7 - y * 1.2;
    y = y * 1.7 + x * 1.2;
    x = nextX;
    amplitude *= .5;
  }
  return value;
}

const caramel = [
  [2, 1, 8], [9, 4, 13], [23, 9, 17], [43, 15, 17], [74, 25, 15],
  [116, 45, 19], [169, 79, 28], [226, 135, 52], [255, 200, 112]
];

function nebula(ctx, width, height, rand) {
  const sky = ctx.createImageData(width, height);
  const pixels = sky.data;
  const aspect = width / height;
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const warp = vapor(u * 4 * aspect + 11, v * 4);
      const cloud = vapor(u * 7 * aspect + warp * 2.4, v * 9 + warp * 2.8);
      // A tilted, curled dust lane with a dark interior and two broken bright edges.
      const lane = v - .87 + .66 * u + .07 * Math.sin(8 * u + .4) + warp * .41;
      const distance = Math.abs(lane + .23 * cloud);
      const rim = Math.exp(-Math.abs(distance - .064) * 29);
      const haze = Math.exp(-distance * 6);
      const sides = .44 + .56 * Math.pow(Math.abs(2 * u - 1), 1.4);
      const streaks = Math.max(0, .68 + 2.4 * cloud + 1.4 * warp);
      const dust = (rim * 4 + haze * 3.9) * sides * streaks;
      const base = Math.pow(v, 5) * (3.7 + 2 * cloud);
      const light = Math.min(7.99, Math.max(0, base + dust + (rand() - .5) * .18));
      const band = Math.floor(light);
      const index = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        pixels[index + c] = mix(caramel[band][c], caramel[band + 1][c], light - band);
      }
      pixels[index + 3] = 255;
      if (dust > 1 && rand() < dust * .005) {
        pixels[index] = 150 + rand() * 105;
        pixels[index + 1] = 68 + rand() * 92;
        pixels[index + 2] = 22;
      }
    }
  }
  ctx.putImageData(sky, 0, 0);
}

function sodaSurf(ctx, w, h, rand) {
  const scale = Math.min(h / 380, w / 310);
  const depth = Math.min(.112 * h, .09 * w);
  const crest = new Float32Array(w);
  // Overlapping swells of vanilla foam, with a low point beneath the pilot.
  for (let x = 0; x < w; x++) {
    const u = x / w;
    const swell = .135 + .63 * (2 * u - 1) ** 2
      + .073 * Math.sin(29 * u + 1) + .041 * Math.sin(63 * u);
    crest[x] = h - depth * (swell + .15 * noise(x / (21 * scale), 15));
  }
  for (let i = 0; i < w / (5 * scale); i++) {
    const center = Math.floor(rand() * w);
    const radius = scale * (2 + 8 * rand() ** 2);
    const top = crest[center] + radius * .68;
    for (let x = Math.max(0, Math.ceil(center - radius)); x < Math.min(w, center + radius); x++) {
      const edge = top - Math.sqrt(radius ** 2 - (x - center) ** 2);
      crest[x] = Math.min(crest[x], edge);
    }
  }
  const head = ['#fffce6', '#fff0c1', '#ffe2a0', '#ffbd5a', '#e97618', '#852700'];
  const soda = ['#270602', '#4f0e01', '#7b1c00', '#b24203', '#ff9011', '#ffe183'];
  for (let x = 0; x < w; x++) {
    const surface = Math.round(crest[x] + rand() * .9);
    const thickness = scale * (3 + noise(x / (16 * scale), 34) ** 2 * 9
      + noise(x / (4 * scale), 7) ** 4 * 4);
    for (let y = surface; y < h; y++) {
      const d = (y - surface) / thickness;
      const grain = rand();
      if (d < 1) {
        const shade = d * 5 + (grain - .5) * 2.2;
        ctx.fillStyle = head[Math.max(0, Math.min(5, Math.floor(shade)))];
      } else {
        const wave = (y - surface * .38) / scale + 2 * Math.sin(x * .11);
        const ripple = noise(x / (15 * scale), wave * .41) + grain * .18;
        ctx.fillStyle = soda[Math.max(0, Math.min(5, Math.floor(ripple * 6 - 1.8)))];
      }
      ctx.fillRect(x, y, 1, 1);
    }
    if (rand() < .28) {
      ctx.fillStyle = rand() > .5 ? '#fff6cf' : '#ffa320';
      ctx.fillRect(x, surface - 2 - Math.floor(rand() ** 3 * 10 * scale), 1, 1);
    }
  }
}

export function scenery(width, height) {
  const layer = document.createElement('canvas');
  const resolution = 540 / Math.max(width, height);
  layer.width = Math.max(1, Math.round(width * resolution));
  layer.height = Math.max(1, Math.round(height * resolution));
  const ctx = layer.getContext('2d');
  const rand = randomSource(4815);
  nebula(ctx, layer.width, layer.height, rand);
  sodaSurf(ctx, layer.width, layer.height, rand);
  return layer;
}
