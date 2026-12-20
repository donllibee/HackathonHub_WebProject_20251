import { taskStatuses } from './taskStatus.js';

export function readMyTasksFilters(params) {
  const single = key => params.getAll(key).length === 1 ? params.get(key) : '';
  const status = single('status');
  const teamId = single('teamId');
  const deadline = single('deadline');
  const sort = single('sort');
  const rawPage = single('page');
  const page = /^[1-9]\d*$/.test(rawPage) && Number.isSafeInteger(Number(rawPage)) && Number.isSafeInteger((Number(rawPage) - 1) * 20) ? Number(rawPage) : 1;
  return {
    q: single('q').trim().slice(0, 200),
    status: Object.hasOwn(taskStatuses, status) ? status : '',
    teamId: /^[a-f\d]{24}$/i.test(teamId) ? teamId.toLowerCase() : '',
    deadline: ['overdue', 'due_soon', 'none'].includes(deadline) ? deadline : '',
    sort: ['priority', 'due_asc', 'due_desc', 'updated_desc'].includes(sort) ? sort : 'priority',
    page,
  };
}

export function myTasksSearch(filters) {
  const params = new URLSearchParams();
  for (const key of ['status', 'q', 'teamId', 'deadline']) if (filters[key]) params.set(key, filters[key]);
  if (filters.sort !== 'priority') params.set('sort', filters.sort);
  if (filters.page > 1) params.set('page', String(filters.page));
  return params.toString();
}

export function myTasksReturn(value) {
  if (typeof value !== 'string' || !/^\/my-tasks(?:\?[^#\\\r\n]*)?$/.test(value)) return null;
  const search = myTasksSearch(readMyTasksFilters(new URLSearchParams(value.includes('?') ? value.slice(value.indexOf('?') + 1) : '')));
  return `/my-tasks${search ? `?${search}` : ''}`;
}
