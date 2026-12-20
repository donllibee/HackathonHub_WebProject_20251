const { fail, id } = require('./teamInput');

module.exports = function personalTaskQuery(query) {
  const allowed = ['q', 'status', 'teamId', 'overdue', 'deadline', 'dueFrom', 'dueTo', 'sort', 'page', 'limit'];
  if (Object.keys(query).some(key => !allowed.includes(key)) || Object.values(query).some(value => typeof value !== 'string')) fail(400, 'Query không hợp lệ.');
  function integer(key, fallback, maximum) {
    if (query[key] === undefined) return fallback;
    if (!/^[1-9]\d*$/.test(query[key])) fail(400, 'Phân trang không hợp lệ.');
    const value = Number(query[key]);
    if (!Number.isSafeInteger(value) || value > maximum) fail(400, 'Phân trang không hợp lệ.');
    return value;
  }
  function date(key) {
    const value = query[key];
    if (value === undefined) return undefined;
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !Number.isFinite(Date.parse(value))) fail(400, 'Khoảng ngày không hợp lệ.');
    const calendar = value.slice(0, 10);
    if (new Date(calendar).toISOString().slice(0, 10) !== calendar) fail(400, 'Ngày không tồn tại.');
    return new Date(value);
  }
  const page = integer('page', 1, Number.MAX_SAFE_INTEGER);
  const limit = integer('limit', 20, 50);
  if (!Number.isSafeInteger((page - 1) * limit)) fail(400, 'Phân trang không hợp lệ.');
  if (query.q !== undefined && query.q.length > 200) fail(400, 'Tìm kiếm quá dài.');
  if (query.status !== undefined && !['todo', 'in_progress', 'in_review', 'done'].includes(query.status)) fail(400, 'Trạng thái không hợp lệ.');
  if (query.teamId !== undefined) id(query.teamId);
  if (query.overdue !== undefined && !['true', 'false'].includes(query.overdue)) fail(400, 'Bộ lọc quá hạn không hợp lệ.');
  if (query.deadline !== undefined && !['overdue', 'due_soon', 'none'].includes(query.deadline)) fail(400, 'Bộ lọc thời hạn không hợp lệ.');
  if (query.deadline !== undefined && query.overdue !== undefined) fail(400, 'Không kết hợp deadline và overdue.');
  if (query.deadline === 'none' && (query.dueFrom !== undefined || query.dueTo !== undefined)) fail(400, 'Không kết hợp không thời hạn và khoảng ngày.');
  const sort = query.sort === undefined ? 'priority' : query.sort;
  if (!['priority', 'due_asc', 'due_desc', 'updated_desc'].includes(sort)) fail(400, 'Sắp xếp không hợp lệ.');
  const dueFrom = date('dueFrom');
  const dueTo = date('dueTo');
  if (dueFrom && dueTo && dueFrom >= dueTo) fail(400, 'Khoảng ngày không hợp lệ.');
  return { q: query.q?.trim() || '', status: query.status, teamId: query.teamId?.toLowerCase(), deadline: query.deadline || (query.overdue === 'true' ? 'overdue' : undefined), dueFrom, dueTo, sort, page, limit };
};
