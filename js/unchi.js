const INK = '#3b2016';
const BROWN = ['#b0713f', '#b0713f', '#b0713f'];
const LIGHT = ['#cf935a', '#cf935a', '#cf935a'];
const DARK = ['#8a5230', '#8a5230', '#8a5230'];

const line = (d, width = 4) =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x, y, r, fill = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const eye = (x) => dot(x, 56, 5) + dot(x + 1.5, 54, 1.8, '#fff');
const star = (x, y, r) =>
  `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="#fff" stroke="${INK}" stroke-width="2"/>`;

const EYES = eye(38) + eye(62);
const SMILE = line('M41 73Q50 83 59 73');
const CHEEKS = dot(25, 74, 5, '#ff8fa3') + dot(75, 74, 5, '#ff8fa3');

/** colors: 下段・中段・先端の色 */
const DESIGNS = [
  { name: 'にっこり', colors: BROWN, face: EYES + SMILE },
  { name: 'ウインク', colors: LIGHT, face: eye(38) + line('M56 57Q62 51 68 57') + SMILE },
  {
    name: 'びっくり',
    colors: BROWN,
    face: dot(38, 55, 8, '#fff') + dot(62, 55, 8, '#fff') + dot(38, 55, 3.5) + dot(62, 55, 3.5) + dot(50, 78, 6),
  },
  { name: 'ねむい', colors: LIGHT, face: line('M32 56H44') + line('M56 56H68') + dot(50, 77, 3.5) },
  {
    name: 'おこり',
    colors: DARK,
    face: line('M31 48L44 53') + line('M69 48L56 53') + dot(39, 59, 4) + dot(61, 59, 4) + line('M41 80Q50 71 59 80'),
  },
  { name: 'ピンク', colors: ['#ff9fb8', '#ffb3c7', '#ffc7d6'], face: EYES + SMILE + dot(25, 74, 5, '#f2557f') + dot(75, 74, 5, '#f2557f') },
  { name: '金色', colors: ['#f5b921', '#ffcb3d', '#ffdd6b'], face: EYES + SMILE + star(17, 34, 10) + star(84, 24, 12) },
  {
    name: '王冠',
    colors: BROWN,
    face: `<path d="M31 30L28 8L41 18L50 4L59 18L72 8L69 30Z" fill="#ffd23f" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>${EYES}${SMILE}${CHEEKS}`,
  },
  {
    name: 'サングラス',
    colors: DARK,
    face: `<path d="M24 49H76V55Q74 66 63 66Q53 66 52 56H48Q47 66 37 66Q26 66 24 55Z" fill="${INK}"/>${line('M31 55L35 52', 2.5).replace(INK, '#fff')}${line('M57 55L61 52', 2.5).replace(INK, '#fff')}${line('M43 79Q53 82 60 74')}`,
  },
  { name: '虹色', colors: ['#5cc8f2', '#ffd84d', '#ff7fa5'], face: EYES + SMILE + CHEEKS },
];

/** いちばん面積の広い下段の色 */
export const unchiColor = (design) => DESIGNS[design].colors[0];

export function unchiSvg(design) {
  const { colors, face } = DESIGNS[design];
  const outline = `stroke="${INK}" stroke-width="5" stroke-linejoin="round"`;
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true">' +
    `<rect x="6" y="61" width="88" height="32" rx="16" fill="${colors[0]}" ${outline}/>` +
    `<path d="M32 44C32 30 48 28 46 7C60 12 72 26 68 44Z" fill="${colors[2]}" ${outline}/>` +
    `<rect x="19" y="36" width="62" height="32" rx="16" fill="${colors[1]}" ${outline}/>` +
    `<path d="M27 46Q30 42 35 42M14 73Q16 69 20 68" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="4" stroke-linecap="round"/>` +
    `${face}</svg>`
  );
}
