// GitHub Primer base colors (blue/green/orange/red/pink/yellow/neutral).
export const palette = {
  indigo: { background: '#0969da', foreground: '#ffffff', label: 'Xanh dương' },
  blue: { background: '#1f6feb', foreground: '#ffffff', label: 'Xanh than' },
  emerald: { background: '#1a7f37', foreground: '#ffffff', label: 'Xanh lá' },
  orange: { background: '#bc4c00', foreground: '#ffffff', label: 'Cam' },
  rose: { background: '#cf222e', foreground: '#ffffff', label: 'Đỏ' },
  violet: { background: '#bf3989', foreground: '#ffffff', label: 'Hồng' },
  cyan: { background: '#0d419d', foreground: '#ffffff', label: 'Xanh lam' },
  slate: { background: '#59636e', foreground: '#ffffff', label: 'Xám' },
};
export function avatarColor(value) { return typeof value === 'string' && Object.hasOwn(palette, value) ? value : 'indigo'; }
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('vi', { granularity: 'grapheme' }) : null;
const graphemes = value => segmenter ? [...segmenter.segment(value)].map(s => s.segment) : Array.from(value);
export function initials(name) {
  if (typeof name !== 'string' || !name.trim()) return '?';
  const words = name.normalize('NFC').trim().split(/\s+/u);
  const first = word => graphemes(word)[0];
  const value = (first(words[0]) + (words.length > 1 ? first(words.at(-1)) : '')).toLocaleUpperCase('vi');
  return graphemes(value).slice(0, 2).join('');
}
