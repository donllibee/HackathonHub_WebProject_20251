// Missing/invalid dates stay last; overdue is a warning, never a stored status.
export function timestamp(value) {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : null;
}
export const deadlineOf = item => timestamp(item.hackathon?.registrationDeadline);
export const isRegistrationOverdue = (item, now) => item.status === 'saved' && deadlineOf(item) !== null && deadlineOf(item) < now;
export function selectRegistrations(items, { search, status, deadline, sort }, now) {
  const query = search.trim().toLowerCase();
  return items.filter(item => (!status || item.status === status)
    && (!query || (item.hackathon?.title || '').toLowerCase().includes(query))
    && (deadline === 'all' || (deadline === 'overdue' ? isRegistrationOverdue(item, now) : deadlineOf(item) !== null && deadlineOf(item) >= now)))
    .sort((a, b) => {
      const left = sort === 'newest' ? timestamp(a.createdAt) : deadlineOf(a);
      const right = sort === 'newest' ? timestamp(b.createdAt) : deadlineOf(b);
      if (left === null && right !== null) return 1;
      if (right === null && left !== null) return -1;
      if (left !== null && right !== null) {
        if (sort === 'nearest' && (left >= now) !== (right >= now)) return left >= now ? -1 : 1;
        if (left !== right) return sort === 'nearest' ? left - right : right - left;
      }
      return String(a._id).localeCompare(String(b._id));
    });
}
