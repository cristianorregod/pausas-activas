const { query } = require('../db/query');
const { createId } = require('../lib/ids');

async function create(db, { deviceId, messageId, shownAt }) {
  const result = await query(
    db,
    `INSERT INTO reminder_logs (id, device_id, message_id, shown_at)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [createId(), deviceId, messageId, shownAt]
  );

  return result.rows[0];
}

function buildReportFilters({ from, to, deviceId, userId }, values) {
  const filters = [];

  values.push(from);
  filters.push(`rl.shown_at >= $${values.length}`);

  values.push(to);
  filters.push(`rl.shown_at <= $${values.length}`);

  if (deviceId) {
    values.push(deviceId);
    filters.push(`rl.device_id = $${values.length}`);
  }

  if (userId) {
    values.push(userId);
    filters.push(`d.user_id = $${values.length}`);
  }

  return `WHERE ${filters.join(' AND ')}`;
}

async function listReport(db, filters, { limit, offset }) {
  const values = [];
  const whereClause = buildReportFilters(filters, values);
  values.push(limit, offset);

  const itemsResult = await query(
    db,
    `SELECT rl.id,
            rl.shown_at,
            m.id AS message_id,
            m.content AS message_content,
            d.id AS device_id,
            d.machine_name,
            u.id AS user_id,
            u.username
     FROM reminder_logs rl
     JOIN devices d ON d.id = rl.device_id
     JOIN users u ON u.id = d.user_id
     LEFT JOIN messages m ON m.id = rl.message_id
     ${whereClause}
     ORDER BY rl.shown_at DESC
     LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values
  );

  const totalResult = await query(
    db,
    `SELECT COUNT(*)::int AS total
     FROM reminder_logs rl
     JOIN devices d ON d.id = rl.device_id
     JOIN users u ON u.id = d.user_id
     LEFT JOIN messages m ON m.id = rl.message_id
     ${whereClause}`,
    values.slice(0, values.length - 2)
  );

  return {
    items: itemsResult.rows,
    total: totalResult.rows[0].total
  };
}

async function getReportSummary(db, filters) {
  const values = [];
  const whereClause = buildReportFilters(filters, values);
  const result = await query(
    db,
    `SELECT COUNT(*)::int AS total_reminders,
            COUNT(DISTINCT rl.device_id)::int AS unique_devices
     FROM reminder_logs rl
     JOIN devices d ON d.id = rl.device_id
     JOIN users u ON u.id = d.user_id
     LEFT JOIN messages m ON m.id = rl.message_id
     ${whereClause}`,
    values
  );

  return result.rows[0];
}

module.exports = { create, listReport, getReportSummary };
