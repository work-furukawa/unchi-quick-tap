const INK = '#3b2016';

export const EFFECTS = [
  { id: 'none', label: 'なし' },
  { id: 'explode', label: '爆発' },
  { id: 'squash', label: '潰れる' },
];

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true">${body}</svg>`;
const polar = (angle, r, cx = 50, cy = 50) =>
  `${(cx + Math.cos(angle) * r).toFixed(1)} ${(cy + Math.sin(angle) * r).toFixed(1)}`;

function jagged(spikes, outer, inner) {
  const points = Array.from({ length: spikes * 2 }, (_, i) =>
    polar((Math.PI * i) / spikes, i % 2 ? inner : outer - (i % 4) * 2));
  return `M${points.join('L')}Z`;
}

function explosion() {
  const rays = Array.from({ length: 12 }, (_, i) => {
    const angle = (Math.PI * (i + 0.5)) / 6;
    return `M${polar(angle, 37)}L${polar(angle, i % 2 ? 48 : 43)}`;
  }).join('');
  return svg(
    `<path class="rays" d="${rays}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` +
    `<g class="blast"><path d="${jagged(12, 35, 23)}" fill="#ff9b3d" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="${jagged(12, 26, 16)}" fill="#ffe14d"/><circle cx="50" cy="50" r="9" fill="#fff"/></g>`,
  );
}

/** しぶきの中心は、うんちの底(y=72)に合わせてある */
function splash(color) {
  const drops = [[8, 60, 5], [18, 42, 4], [33, 32, 5], [50, 24, 4], [67, 32, 5], [83, 42, 4], [92, 60, 5], [12, 84, 3.5], [88, 84, 3.5]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  return svg(
    `<g fill="${color}" stroke="${INK}" stroke-width="2" stroke-linejoin="round">` +
    `<path class="puddle" d="M14 72Q10 63 23 65Q30 57 41 63Q51 56 60 63Q71 57 78 65Q91 63 86 73Q90 82 76 80Q68 88 57 81Q46 89 38 81Q26 87 22 79Q9 81 14 72Z"/>` +
    `<g class="drops">${drops}</g></g>`,
  );
}

export function effectSvg(id, color) {
  if (id === 'explode') return explosion();
  if (id === 'squash') return splash(color);
  return '';
}
