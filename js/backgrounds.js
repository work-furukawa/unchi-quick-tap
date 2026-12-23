// 縦長の画面では左右が切れるので、見せたいものは中央(x=550〜1050)付近にも置く。
// うんちが見えにくくならないよう、淡い色だけを使う。
const scene = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${body}</svg>`;
const rect = (x, y, w, h, fill, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const circle = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const stroke = (d, color, width) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

const cloud = (x, y) =>
  circle(x, y, 34, '#fff') + circle(x + 42, y - 16, 44, '#fff') + circle(x + 90, y, 32, '#fff') + rect(x - 10, y, 112, 34, '#fff', 17);
const sky = (color) => rect(0, 0, 1600, 900, color);
const clouds = cloud(170, 170) + cloud(620, 130) + cloud(900, 250) + cloud(1340, 160);

const tree = (x, y) =>
  rect(x - 9, y - 90, 18, 90, '#dcc7a6', 6) + circle(x - 34, y - 110, 42, '#b5dba0') + circle(x + 34, y - 110, 42, '#b5dba0') + circle(x, y - 150, 52, '#bfe2ab');
const swing =
  stroke('M700 690L740 510L780 690M880 690L920 510L960 690M740 510H920', '#f0b9a6', 12) +
  stroke('M795 510V640M865 510V640', '#c9cfd6', 5) + rect(780, 636, 100, 14, '#f3d489', 7);
const park = scene(
  sky('#d9f1fb') + circle(1010, 110, 56, '#fff0b8') + clouds +
  path('M0 620Q200 520 420 600T860 590T1260 600T1600 570V900H0Z', '#d3ecbf') +
  tree(120, 650) + tree(380, 660) + tree(600, 655) + tree(1030, 655) + tree(1270, 660) + tree(1500, 650) +
  rect(0, 650, 1600, 250, '#dff2c9') + swing +
  path('M690 900Q760 800 1010 770T1600 730V790Q1200 800 1080 830T960 900Z', '#f6ebcf') +
  [[90, 780], [330, 840], [590, 770], [640, 850], [1040, 870], [1330, 860]].map(([x, y]) => circle(x, y, 8, '#fff') + circle(x, y, 3, '#ffd98a')).join(''),
);

function building(x, width, height, color) {
  const top = 720 - height;
  let windows = '';
  for (let y = top + 28; y < 680; y += 52) {
    for (let wx = x + 20; wx + 24 <= x + width - 12; wx += 42) windows += rect(wx, y, 24, 28, '#f4f8fd', 3);
  }
  return rect(x, top, width, height, color, 6) + windows;
}
const city = scene(
  sky('#e4eef9') + clouds +
  [[20, 250], [190, 340], [370, 280], [560, 400], [740, 310], [900, 430], [1090, 290], [1260, 370], [1430, 300]].map(([x, h]) => rect(x, 720 - h, 150, h, '#d5e0ee', 6)).join('') +
  building(-20, 170, 200, '#c9d7ea') + building(170, 150, 270, '#ecd9d2') + building(340, 180, 170, '#d3e3d6') +
  building(540, 140, 250, '#c9d7ea') + building(700, 190, 180, '#f0e3c8') + building(910, 140, 290, '#d9d2ea') +
  building(1070, 180, 190, '#d3e3d6') + building(1270, 140, 260, '#ecd9d2') + building(1430, 190, 210, '#c9d7ea') +
  rect(0, 720, 1600, 44, '#edf0f3') + rect(0, 764, 1600, 136, '#d6dbe1') +
  Array.from({ length: 14 }, (_, i) => rect(20 + i * 120, 826, 64, 10, '#fff', 5)).join(''),
);

const peak = (x, base, half, height, color) => {
  const top = base - height;
  const at = (k) => [half * k, top + height * k];
  const [dx, y] = at(0.3);
  return path(`M${x - half} ${base}L${x} ${top}L${x + half} ${base}Z`, color) +
    path(`M${x} ${top}L${x + dx} ${y}L${x + dx * 0.45} ${y - 22}L${x} ${y + 16}L${x - dx * 0.45} ${y - 22}L${x - dx} ${y}Z`, '#fff');
};
const pine = (x, y, s = 1) =>
  rect(x - 6 * s, y - 20 * s, 12 * s, 20 * s, '#d8c4a4') +
  path(`M${x} ${y - 130 * s}L${x + 34 * s} ${y - 70 * s}H${x - 34 * s}Z M${x} ${y - 95 * s}L${x + 44 * s} ${y - 18 * s}H${x - 44 * s}Z`, '#b3d6bb');
const mountain = scene(
  sky('#dff1fb') + circle(560, 150, 50, '#fff0b8') + clouds +
  peak(260, 720, 400, 400, '#cfdeeb') + peak(1330, 720, 430, 430, '#cfdeeb') + peak(800, 720, 430, 500, '#c3d5e5') +
  path('M0 660Q220 560 460 650T900 640T1320 650T1600 610V900H0Z', '#cde5cf') +
  [[90, 730, 1], [230, 760, 1.2], [430, 740, 1], [580, 750, 1.1], [690, 735, 0.8], [990, 750, 1.2], [1130, 735, 0.9], [1330, 760, 1.2], [1500, 735, 1]].map((p) => pine(...p)).join('') +
  path('M0 780Q400 700 800 770T1600 750V900H0Z', '#dcefc6'),
);

const ripple = (x, y, w) => stroke(`M${x} ${y}q${w / 4} -10 ${w / 2} 0t${w / 2} 0`, '#e9f8fd', 6);
const reed = (x, y) =>
  stroke(`M${x} ${y}V${y - 110}M${x + 22} ${y}V${y - 80}M${x} ${y}Q${x - 20} ${y - 50} ${x - 34} ${y - 70}`, '#b5d8a6', 7) +
  rect(x - 7, y - 140, 14, 42, '#dcc09a', 7) + rect(x + 15, y - 108, 14, 38, '#dcc09a', 7);
const boat =
  path('M800 505V610H890Z', '#fff') + path('M790 530V610H735Z', '#ffe0d6') + stroke('M795 495V625', '#d8c4a4', 7) +
  path('M715 625H905Q890 665 855 665H765Q730 665 715 625Z', '#f0c3a8');
const lake = scene(
  sky('#e0f3fc') + circle(1000, 120, 52, '#fff0b8') + clouds +
  path('M0 540Q180 400 400 480T820 460T1240 470T1600 420V600H0Z', '#cfe3dc') +
  path('M0 560Q260 490 560 540T1100 530T1600 520V620H0Z', '#c9e5c4') +
  rect(0, 570, 1600, 330, '#c4e6f4') +
  [[80, 640, 120], [340, 720, 140], [580, 640, 90], [940, 690, 110], [620, 760, 150], [860, 810, 120], [1180, 650, 140], [1400, 750, 130]].map((r) => ripple(...r)).join('') +
  boat + path('M0 850Q300 800 620 870T1100 870T1600 830V900H0Z', '#dcefc6') +
  reed(150, 860) + reed(420, 860) + reed(600, 885) + reed(1010, 885) + reed(1300, 870) + reed(1500, 855),
);

/** svgが空の「トイレ」は、CSSのタイル模様をそのまま見せる。themeはブラウザの枠の色 */
export const BACKGROUNDS = [
  { id: 'toilet', label: 'トイレ', theme: '#cdeee6', svg: '' },
  { id: 'park', label: '公園', theme: '#d9f1fb', svg: park },
  { id: 'city', label: '街中', theme: '#e4eef9', svg: city },
  { id: 'mountain', label: '山', theme: '#dff1fb', svg: mountain },
  { id: 'lake', label: '湖', theme: '#e0f3fc', svg: lake },
];
