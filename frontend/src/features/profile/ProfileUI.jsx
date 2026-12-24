import Avatar from '../../components/Avatar.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import AvailabilityBadge from './AvailabilityBadge.jsx';
import { roleLabels, experienceLabels } from './profileLabels.js';
import { labels } from './profileForm.js';
import './profile.css';

export function ProfileHeader({ name, profile, admin = false, owner = false, actions, personalOnly = false }) {
  const role = roleLabels[profile.preferredRole];
  const showRole = role && role !== roleLabels[''] && role.toLocaleLowerCase() !== profile.headline?.trim().toLocaleLowerCase();
  return <header className="profile-header">
    <div className="profile-cover" aria-hidden="true"><span /></div>
    <div className="profile-identity">
      <div className="profile-avatar"><Avatar name={name} color={profile.avatarColor} size="lg" /></div>
      <div className="min-w-0 flex-1">
        <p className="profile-eyebrow">{personalOnly ? 'Hồ sơ quản trị viên' : owner ? 'Hồ sơ của bạn' : 'Hồ sơ thành viên'}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{name}</h1>
        {admin && <span className="mt-2 inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">Quản trị viên</span>}
        {profile.headline && <p className="mt-2 text-base text-slate-700">{profile.headline}</p>}
        {(profile.organization || (!personalOnly && showRole)) && <p className="mt-2 text-sm text-slate-600">{[profile.organization, !personalOnly && showRole && role].filter(Boolean).join(' · ')}</p>}
        {!personalOnly && !owner && <div className="mt-3"><AvailabilityBadge value={profile.availability} /></div>}
      </div>
    </div>
    {actions && <div className="profile-header-actions">{actions}</div>}
  </header>;
}

export function ProfileSection({ title, children, className = '' }) {
  return <section className={`profile-card ${className}`}><h2 className="profile-section-title">{title}</h2>{children}</section>;
}

export function ProfileSkills({ skills = [], owner = false }) {
  return skills.length ? <ul className="flex flex-wrap gap-2">{skills.map(skill => <li key={skill} className="profile-skill">{skill}</li>)}</ul> : owner ? <EmptyState className="profile-empty" title="Chưa có kỹ năng" hint="Thêm kỹ năng trong phần Thông tin cá nhân." /> : null;
}

function SocialIcon({ type }) {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false">
    {type === 'facebook' ? <path d="M14 22v-9h3l.5-4H14V7c0-1 .3-2 2-2h2V1.5C17.3 1.2 16 1 15 1c-3 0-5 2-5 5v3H7v4h3v9Z" />
      : type === 'linkedin' ? <><rect x="2" y="8" width="4" height="14" /><circle cx="4" cy="4" r="2" /><path d="M9 8h4v2c1-2 3-2 4-2 4 0 5 3 5 6v8h-4v-8c0-2-1-3-2-3-2 0-3 1-3 3v8H9Z" /></>
      : type === 'github' ? <path d="M12 1a11 11 0 0 0-3.5 21.4v-2.7c-2.8.6-3.4-1.2-3.4-1.2-.5-1.2-1.2-1.5-1.2-1.5-1-.7.1-.6.1-.6 1 .1 1.6 1.1 1.6 1.1.9 1.5 2.4 1.1 3 .8.1-.7.4-1.1.7-1.4-2.3-.3-4.7-1.2-4.7-5.1 0-1.1.4-2 1.1-2.8-.1-.3-.5-1.3.1-2.7 0 0 .9-.3 2.8 1.1a10 10 0 0 1 5.2 0c2-1.4 2.8-1.1 2.8-1.1.6 1.4.2 2.4.1 2.7.7.8 1.1 1.7 1.1 2.8 0 4-2.4 4.8-4.7 5.1.4.3.7.9.7 1.9v3.6A11 11 0 0 0 12 1Z" />
      : <g fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18" /></g>}
  </svg>;
}

export function ProfileLinks({ links = {}, owner = false }) {
  const items = Object.entries(links).filter(([, url]) => url);
  return items.length ? <ul className="grid gap-2">{items.map(([key, url]) => <li key={key}><a className="hh-link profile-social" href={url} target="_blank" rel="noopener noreferrer"><span>{labels[key] || key}</span><SocialIcon type={key} /><span className="sr-only"> (mở trong tab mới)</span></a></li>)}</ul> : owner ? <EmptyState className="profile-empty" title="Chưa có liên kết" hint="Bổ sung GitHub, LinkedIn hoặc portfolio của bạn." /> : null;
}

export function ProfileDetails({ profile, email }) {
  const values = [['Chuyên ngành', profile.major], ['Địa điểm', profile.location], ['Kinh nghiệm', experienceLabels[profile.experienceLevel]], ['Email', email]].filter(([, value]) => value && value !== experienceLabels['']);
  return values.length ? <dl className="profile-details">{values.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : null;
}

export function ProfilePortfolio({ profile, email, owner = false }) {
  const hasDetails = email || profile.major || profile.location || (profile.experienceLevel && experienceLabels[profile.experienceLevel]);
  const hasLinks = profile.socialLinks && Object.values(profile.socialLinks).some(Boolean);
  const hasMain = owner || profile.bio || profile.skills?.length > 0;
  const hasAside = owner || hasDetails || hasLinks;
  if (!hasMain && !hasAside) return null;
  return <div className={`profile-portfolio ${hasMain && hasAside ? '' : 'profile-portfolio-single'}`}>
    {hasMain && <div className="min-w-0 space-y-5">
      {(owner || profile.bio) && <ProfileSection title="Giới thiệu">{profile.bio ? <p className="profile-bio">{profile.bio}</p> : <EmptyState className="profile-empty" title="Chưa có lời giới thiệu" hint="Chia sẻ đôi điều về sở thích và định hướng của bạn trong Thông tin cá nhân." />}</ProfileSection>}
      {(owner || profile.skills?.length > 0) && <ProfileSection title="Kỹ năng"><ProfileSkills skills={profile.skills} owner={owner} /></ProfileSection>}
    </div>}
    {hasAside && <div className="min-w-0 space-y-5">
      {hasDetails && <ProfileSection title="Thông tin & chuyên môn"><ProfileDetails profile={profile} email={email} /></ProfileSection>}
      {(owner || hasLinks) && <ProfileSection title="Liên kết"><ProfileLinks links={profile.socialLinks} owner={owner} /></ProfileSection>}
    </div>}
  </div>;
}
