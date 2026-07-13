const schedulesRepository = require('../repositories/schedules.repository');
const { buildPaginationMeta, getPagination } = require('../lib/pagination');
const { conflict, notFound } = require('../lib/errors');

function serializeSchedule(schedule) {
  return {
    id: schedule.id,
    label: schedule.label,
    durationSeconds: schedule.duration_seconds,
    times: schedule.times,
    isActive: schedule.is_active,
    createdBy: schedule.created_by
      ? {
          id: schedule.created_by,
          username: schedule.created_by_username
        }
      : null,
    createdAt: schedule.created_at,
    updatedAt: schedule.updated_at
  };
}

async function withTransaction(db, callback) {
  const client = typeof db.connect === 'function' ? await db.connect() : db;

  await client.query('BEGIN');
  try {
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    if (client !== db && typeof client.release === 'function') {
      client.release();
    }
  }
}

async function listSchedules(db, query) {
  const pagination = getPagination(query);
  const result = await schedulesRepository.list(db, pagination);
  return {
    data: result.items.map(serializeSchedule),
    meta: buildPaginationMeta({
      page: pagination.page,
      limit: pagination.limit,
      total: result.total
    })
  };
}

async function createSchedule(db, adminUserId, payload) {
  return withTransaction(db, async (client) => {
    const schedule = await schedulesRepository.create(client, {
      ...payload,
      createdBy: adminUserId
    });
    return serializeSchedule(schedule);
  });
}

async function updateSchedule(db, scheduleId, payload) {
  const existing = await schedulesRepository.findById(db, scheduleId);
  if (!existing) {
    throw notFound('Schedule not found');
  }

  if (existing.is_active) {
    throw conflict('Active schedules cannot be edited');
  }

  return withTransaction(db, async (client) => {
    const updated = await schedulesRepository.update(client, scheduleId, payload);
    return serializeSchedule(updated);
  });
}

async function activateSchedule(db, scheduleId) {
  const target = await schedulesRepository.findById(db, scheduleId);
  if (!target) {
    throw notFound('Schedule not found');
  }

  const currentActive = await schedulesRepository.findActive(db);

  return withTransaction(db, async (client) => {
    let deactivated = null;
    if (currentActive && currentActive.id !== target.id) {
      const updatedCurrent = await schedulesRepository.update(client, currentActive.id, { isActive: false });
      deactivated = serializeSchedule(updatedCurrent);
    }

    const activated = serializeSchedule(await schedulesRepository.update(client, target.id, { isActive: true }));

    return {
      activated,
      deactivated
    };
  });
}

async function deleteSchedule(db, scheduleId) {
  const existing = await schedulesRepository.findById(db, scheduleId);
  if (!existing) {
    throw notFound('Schedule not found');
  }

  if (existing.is_active) {
    throw conflict('Active schedules cannot be deleted');
  }

  await schedulesRepository.deleteById(db, scheduleId);
}

module.exports = {
  listSchedules,
  createSchedule,
  updateSchedule,
  activateSchedule,
  deleteSchedule
};
