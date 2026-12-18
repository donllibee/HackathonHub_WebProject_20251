export const palette = {
  indigo: { background: '#4F46E5', foreground: '#FFFFFF', label: 'Chàm' },
  blue: { background: '#2563EB', foreground: '#FFFFFF', label: 'Xanh dương' },
  emerald: { background: '#059669', foreground: '#000000', label: 'Xanh ngọc' },
  orange: { background: '#EA580C', foreground: '#000000', label: 'Cam' },
  rose: { background: '#E11D48', foreground: '#FFFFFF', label: 'Hồng đỏ' },
  violet: { background: '#7C3AED', foreground: '#FFFFFF', label: 'Tím' },
  cyan: { background: '#0E7490', foreground: '#FFFFFF', label: 'Xanh lam' },
  slate: { background: '#475569', foreground: '#FFFFFF', label: 'Xám' },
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
