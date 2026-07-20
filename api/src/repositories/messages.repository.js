const { query } = require('../db/query');
const { createId } = require('../lib/ids');

async function findActive(db) {
  const result = await query(
    db,
    'SELECT id, title, content, exercises FROM messages WHERE is_active = TRUE ORDER BY created_at ASC'
  );
  return result.rows;
}

async function findById(db, id) {
  const result = await query(db, 'SELECT * FROM messages WHERE id = $1', [id]);
  return result.rows[0] || null;
}

async function list(db, { isActive, limit, offset }) {
  const filters = [];
  const values = [];

  if (typeof isActive === 'boolean') {
    values.push(isActive);
    filters.push(`is_active = $${values.length}`);
  }

  const whereClause = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';
  values.push(limit, offset);

  const itemsResult = await query(
    db,
    `SELECT * FROM messages
     ${whereClause}
     ORDER BY created_at DESC
     LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values
  );
  const totalResult = await query(
    db,
    `SELECT COUNT(*)::int AS total FROM messages ${whereClause}`,
    values.slice(0, values.length - 2)
  );

  return {
    items: itemsResult.rows,
    total: totalResult.rows[0].total
  };
}

async function create(db, { title, content, exercises, isActive }) {
  const result = await query(
    db,
    `INSERT INTO messages (id, title, content, exercises, is_active)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [createId(), title, content, JSON.stringify(exercises), isActive]
  );
  return result.rows[0];
}

async function update(db, id, changes) {
  const assignments = [];
  const values = [id];

  if (Object.hasOwn(changes, 'title')) {
    values.push(changes.title);
    assignments.push(`title = $${values.length}`);
  }

  if (Object.hasOwn(changes, 'content')) {
    values.push(changes.content);
    assignments.push(`content = $${values.length}`);
  }

  if (Object.hasOwn(changes, 'exercises')) {
    values.push(JSON.stringify(changes.exercises));
    assignments.push(`exercises = $${values.length}`);
  }

  if (Object.hasOwn(changes, 'isActive')) {
    values.push(changes.isActive);
    assignments.push(`is_active = $${values.length}`);
  }

  if (assignments.length === 0) {
    return findById(db, id);
  }

  const result = await query(
    db,
    `UPDATE messages
     SET ${assignments.join(', ')}, updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    values
  );
  return result.rows[0] || null;
}

async function deleteById(db, id) {
  const result = await query(db, 'DELETE FROM messages WHERE id = $1', [id]);
  return result.rowCount > 0;
}

module.exports = { findActive, findById, list, create, update, deleteById };
