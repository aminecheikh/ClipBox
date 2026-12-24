import { drawLogo } from '../logo.ts';
import { disc, layer, noise, pick, rect, SHADOW, type Paint } from '../pixels.ts';
import { barbecue, house, kettleGrill, pergola, stones } from './buildings.ts';
import { driveWithGate, footpath, hotTub, pool } from './garden.ts';
import { VILLA } from './layout.ts';
import { cypress, hedge, lawn, OAK, OLIVE, REDBUD, tree, woods } from './plants.ts';

const { width, height } = VILLA;

function meadow(paint: Paint): void {
  lawn(paint, 0, 0, width, height);
  for (let i = 0; i < 800; i += 1) {
    const color = i % 3 ? '#6bae45' : '#a3dd74';
    rect(paint, noise(i) * width, noise(i + 900) * height, 1, 2, color);
  }
  for (let i = 0; i < 90; i += 1) {
    const [x, y] = [noise(i + 40) * width, 40 + noise(i + 300) * 195];
    rect(paint, x, y, 1, 1, pick(['#ffffff', '#ffe14d'], i));
  }
}

function gardenWall(paint: Paint): void {
  woods(paint, width, 0, (x) => 4 + noise(x) * 3);
  stones(paint, [78, 9, 638, 9], 3);
  rect(paint, 78, 8, 638, 1, '#e8d3a8');
  rect(paint, 78, 18, 638, 2, SHADOW);
}

function cypressRow(paint: Paint): void {
  for (let i = 0; i < 24; i += 1) {
    cypress(paint, Math.floor(300 + i * 17.4), 34 + (i % 2) * 2, 30);
  }
}

function plantsByTheHouse(paint: Paint): void {
  const blossom = ['#f0b3da', '#b6d95a', '#d97fc0'] as const;
  tree(paint, { x: 98, base: 158, radius: 15, colors: REDBUD, trunk: '#6b4a40', blossom });
  tree(paint, { x: 262, base: 160, radius: 13, colors: OLIVE, trunk: '#8a7a68' });
  disc(paint, 246, 156, 7, '#4f8f58');
  disc(paint, 245, 153, 5, '#74ad6f');
}

/** Everything that never moves, on one canvas that is drawn once. */
export function createGround(tubSign: string | null): HTMLCanvasElement {
  return layer(width, height, (paint) => {
    meadow(paint);
    gardenWall(paint);
    driveWithGate(paint);
    cypressRow(paint);
    footpath(paint);
    house(paint);
    plantsByTheHouse(paint);
    kettleGrill(paint);
    pergola(paint);
    hedge(paint, [289, 32, 11, 100]);
    hedge(paint, [291, 166, 11, 74]);
    hedge(paint, [394, 144, 11, 96]);
    barbecue(paint);
    hotTub(paint, tubSign);
    pool(paint);
    drawLogo(paint, 478, 41);
    tree(paint, { x: 690, base: 78, radius: 15, colors: OAK });
    tree(paint, { x: 30, base: 104, radius: 15, colors: OAK });
    tree(paint, { x: 456, base: 82, radius: 9, colors: OLIVE, trunk: '#8a7a68' });
  });
}
