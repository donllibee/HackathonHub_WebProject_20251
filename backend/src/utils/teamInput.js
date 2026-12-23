const mongoose = require('mongoose');
function fail(status, message) { const error = new Error(message); error.status = status; throw error; }
function id(value) { if (typeof value !== 'string' || !mongoose.isObjectIdOrHexString(value)) fail(400, 'ID không hợp lệ.'); return value; }
function body(value, allowed, required = []) {
  if (!value || Array.isArray(value) || typeof value !== 'object' || Object.keys(value).some(key => !allowed.includes(key)) || required.some(key => !(key in value))) fail(400, 'Dữ liệu không hợp lệ.');
  return value;
}
function text(value, max, empty = false) { if (typeof value !== 'string' || (!empty && !value.trim()) || value.trim().length > max) fail(400, 'Chuỗi không hợp lệ.'); return value.trim(); }
function taskInput(value, patch = false, statusOnly = false) {
  const allowed = ['title', 'description', 'assigneeId', 'dueDate'];
  if (!patch) allowed.push('status');
  const required = patch ? [] : ['title', 'assigneeId', 'dueDate'];
  if (!patch && value && typeof value === 'object' && !Object.hasOwn(value, 'dueDate')) fail(400, 'Vui lòng chọn hạn hoàn thành.');
  body(value, statusOnly ? ['status'] : allowed, statusOnly ? ['status'] : required);
  if (!Object.keys(value).length) fail(400, 'Không có trường cập nhật.');
  const result = { ...value };
  if ('title' in result) result.title = text(result.title, 200);
  if ('description' in result) result.description = text(result.description, 10000, true);
  if ('assigneeId' in result) id(result.assigneeId);
  if ('status' in result && !['todo', 'in_progress', 'in_review', 'done'].includes(result.status)) fail(400, 'Trạng thái không hợp lệ.');
  if ('dueDate' in result) {
    const value = result.dueDate;
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !Number.isFinite(Date.parse(value))) fail(400, 'Deadline không hợp lệ.');
    const calendar = value.slice(0, 10);
    if (new Date(calendar).toISOString().slice(0, 10) !== calendar) fail(400, 'Ngày không tồn tại.');
  }
  return result;
}
module.exports = { fail, id, body, text, taskInput };
