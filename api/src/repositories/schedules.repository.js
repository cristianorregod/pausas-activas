const { query } = require('../db/query');
const { createId } = require('../lib/ids');

async function loadTimesByScheduleIds(db, scheduleIds) {
  if (scheduleIds.length === 0) {
    return new Map();
  }

  const placeholders = scheduleIds.map((_, index) => `$${index + 1}`).join(', ');
  const result = await query(
    db,
    `SELECT schedule_id, daily_time
     FROM schedule_times
     WHERE schedule_id IN (${placeholders})
     ORDER BY daily_time ASC`,
    scheduleIds
  );

  const timesByScheduleId = new Map(scheduleIds.map((scheduleId) => [scheduleId, []]));
  for (const row of result.rows) {
    timesByScheduleId.get(row.schedule_id).push(row.daily_time);
  }

  return timesByScheduleId;
}

async function attachTimes(db, schedules) {
  if (schedules.length === 0) {
    return schedules;
  }

  const timesByScheduleId = await loadTimesByScheduleIds(db, schedules.map((schedule) => schedule.id));
  return schedules.map((schedule) => ({
    ...schedule,
    times: timesByScheduleId.get(schedule.id) || []
  }));
}

async function replaceTimes(db, scheduleId, times) {
  await query(db, 'DELETE FROM schedule_times WHERE schedule_id = $1', [scheduleId]);

  for (const time of times) {
    await query(
      db,
      `INSERT INTO schedule_times (schedule_id, daily_time)
       VALUES ($1, $2)`,
      [scheduleId, time]
    );
  }
}

async function findActive(db) {
  const result = await query(db, 'SELECT * FROM schedules WHERE is_active = TRUE LIMIT 1');
  if (result.rows.length === 0) {
    return null;
  }

  const [schedule] = await attachTimes(db, [result.rows[0]]);
  return schedule;
}

async function findById(db, id) {
  const result = await query(
    db,
    `SELECT s.*, u.username AS created_by_username
     FROM schedules s
     LEFT JOIN users u ON u.id = s.created_by
     WHERE s.id = $1`,
    [id]
  );
  if (result.rows.length === 0) {
    return null;
  }

  const [schedule] = await attachTimes(db, [result.rows[0]]);
  return schedule;
}

async function list(db, { limit, offset }) {
  const itemsResult = await query(
    db,
    `SELECT s.*, u.username AS created_by_username
     FROM schedules s
     LEFT JOIN users u ON u.id = s.created_by
     ORDER BY s.is_active DESC, s.created_at DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  const totalResult = await query(db, 'SELECT COUNT(*)::int AS total FROM schedules');

  return {
    items: await attachTimes(db, itemsResult.rows),
    total: totalResult.rows[0].total
  };
}

async function create(db, { label, durationSeconds, times, createdBy }) {
  const scheduleId = createId();
  const result = await query(
    db,
    `INSERT INTO schedules (id, label, duration_seconds, created_by)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [scheduleId, label, durationSeconds, createdBy]
  );

  await replaceTimes(db, scheduleId, times);
  return findById(db, result.rows[0].id);
}

async function update(db, id, changes) {
  const assignments = [];
  const values = [id];
  const hasTimes = Object.hasOwn(changes, 'times');

  if (Object.hasOwn(changes, 'label')) {
    values.push(changes.label);
    assignments.push(`label = $${values.length}`);
  }

  if (Object.hasOwn(changes, 'durationSeconds')) {
    values.push(changes.durationSeconds);
    assignments.push(`duration_seconds = $${values.length}`);
  }

  if (Object.hasOwn(changes, 'isActive')) {
    values.push(changes.isActive);
    assignments.push(`is_active = $${values.length}`);
  }

  if (assignments.length === 0 && !hasTimes) {
    return findById(db, id);
  }

  if (assignments.length > 0) {
    await query(
      db,
      `UPDATE schedules
       SET ${assignments.join(', ')}, updated_at = NOW()
       WHERE id = $1`,
      values
    );
  } else {
    await query(db, 'UPDATE schedules SET updated_at = NOW() WHERE id = $1', [id]);
  }

  if (hasTimes) {
    await replaceTimes(db, id, changes.times);
  }

  return findById(db, id);
}

async function deleteById(db, id) {
  const result = await query(db, 'DELETE FROM schedules WHERE id = $1', [id]);
  return result.rowCount > 0;
}

module.exports = { findActive, findById, list, create, update, deleteById };
