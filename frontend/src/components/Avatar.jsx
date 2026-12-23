import { palette, avatarColor, initials } from '../features/profile/avatar.js';
const sizes = { sm: 'h-9 w-9 text-sm', member: 'h-11 w-11 text-sm', md: 'h-14 w-14 text-lg', lg: 'h-24 w-24 text-3xl' };
export default function Avatar({ name, color, size = 'md', label }) {
  const chosen = palette[avatarColor(color)];
  return <span role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ backgroundColor: chosen.background, color: chosen.foreground }} className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${sizes[size] || sizes.md}`}>{initials(name)}</span>;
}
