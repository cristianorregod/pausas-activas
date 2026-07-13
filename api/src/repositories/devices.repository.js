const { query } = require('../db/query');
const { createId } = require('../lib/ids');

async function findByUserAndMachineName(db, userId, machineName) {
  const result = await query(
    db,
    'SELECT * FROM devices WHERE user_id = $1 AND machine_name = $2',
    [userId, machineName]
  );
  return result.rows[0] || null;
}

async function findById(db, id) {
  const result = await query(db, 'SELECT * FROM devices WHERE id = $1', [id]);
  return result.rows[0] || null;
}

async function create(db, { userId, machineName, appVersion, ipAddress, lastSeen }) {
  const result = await query(
    db,
    `INSERT INTO devices (id, user_id, machine_name, app_version, ip_address, last_seen)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [createId(), userId, machineName, appVersion, ipAddress, lastSeen]
  );

  return result.rows[0];
}

async function updateById(db, id, { appVersion, ipAddress, lastSeen }) {
  const result = await query(
    db,
    `UPDATE devices
     SET app_version = $2,
         ip_address = $3,
         last_seen = $4,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id, appVersion, ipAddress, lastSeen]
  );

  return result.rows[0] || null;
}

async function touchHeartbeat(db, id, { appVersion, lastSeen }) {
  const result = await query(
    db,
    `UPDATE devices
     SET app_version = $2,
         last_seen = $3,
         updated_at = NOW()
     WHERE id = $1
     RETURNING last_seen`,
    [id, appVersion, lastSeen]
  );

  return result.rows[0] || null;
}

async function listAdmin(db, { status, userId, limit, offset }) {
  const filters = [];
  const values = [];

  if (userId) {
    values.push(userId);
    filters.push(`d.user_id = $${values.length}`);
  }

  if (status === 'active') {
    filters.push(`d.last_seen >= NOW() - INTERVAL '2 hours'`);
  }

  if (status === 'inactive') {
    filters.push(`d.last_seen < NOW() - INTERVAL '2 hours'`);
  }

  const whereClause = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';
  values.push(limit, offset);

  const itemsResult = await query(
    db,
    `SELECT d.*, u.username, u.email,
            CASE WHEN d.last_seen >= NOW() - INTERVAL '2 hours' THEN 'active' ELSE 'inactive' END AS status
     FROM devices d
     JOIN users u ON u.id = d.user_id
     ${whereClause}
     ORDER BY d.last_seen DESC
     LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values
  );

  const totalResult = await query(
    db,
    `SELECT COUNT(*)::int AS total
     FROM devices d
     JOIN users u ON u.id = d.user_id
     ${whereClause}`,
    values.slice(0, values.length - 2)
  );

  return {
    items: itemsResult.rows,
    total: totalResult.rows[0].total
  };
}

module.exports = {
  findByUserAndMachineName,
  findById,
  create,
  updateById,
  touchHeartbeat,
  listAdmin
};
