const { query } = require('../db/query');
const { createId } = require('../lib/ids');

async function findByEmail(db, email) {
  const result = await query(db, 'SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email]);
  return result.rows[0] || null;
}

async function findByUsername(db, username) {
  const result = await query(db, 'SELECT * FROM users WHERE LOWER(username) = LOWER($1)', [username]);
  return result.rows[0] || null;
}

async function findById(db, id) {
  const result = await query(db, 'SELECT * FROM users WHERE id = $1', [id]);
  return result.rows[0] || null;
}

async function list(db, { limit, offset }) {
  const itemsResult = await query(
    db,
    `SELECT id, username, email, role, is_active, created_at, updated_at
     FROM users
     ORDER BY created_at DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  const totalResult = await query(db, 'SELECT COUNT(*)::int AS total FROM users');

  return {
    items: itemsResult.rows,
    total: totalResult.rows[0].total
  };
}

async function create(db, { username = null, email, passwordHash = null, role = 'user', isActive = true }) {
  const result = await query(
    db,
    `INSERT INTO users (id, username, email, password_hash, role, is_active)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [createId(), username, email, passwordHash, role, isActive]
  );

  return result.rows[0];
}

async function update(db, id, changes) {
  const assignments = [];
  const values = [id];

  if (Object.hasOwn(changes, 'username')) {
    values.push(changes.username);
    assignments.push(`username = $${values.length}`);
  }

  if (Object.hasOwn(changes, 'passwordHash')) {
    values.push(changes.passwordHash);
    assignments.push(`password_hash = $${values.length}`);
  }

  if (Object.hasOwn(changes, 'role')) {
    values.push(changes.role);
    assignments.push(`role = $${values.length}`);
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
    `UPDATE users
     SET ${assignments.join(', ')}, updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    values
  );

  return result.rows[0] || null;
}

async function deactivate(db, id) {
  return update(db, id, { isActive: false });
}

module.exports = {
  findByEmail,
  findByUsername,
  findById,
  list,
  create,
  update,
  deactivate
};
