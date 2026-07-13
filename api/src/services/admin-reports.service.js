const reminderLogsRepository = require('../repositories/reminder-logs.repository');
const { addDays } = require('../lib/time');
const { buildPaginationMeta, getPagination } = require('../lib/pagination');

function serializeReportItem(row) {
  return {
    id: row.id,
    shownAt: row.shown_at,
    message: row.message_id
      ? {
          id: row.message_id,
          content: row.message_content
        }
      : null,
    device: {
      id: row.device_id,
      machineName: row.machine_name
    },
    user: {
      id: row.user_id,
      username: row.username
    }
  };
}

async function getReminderReport(db, query) {
  const now = new Date();
  const from = query.from ? new Date(query.from) : addDays(now, -7);
  const to = query.to ? new Date(query.to) : now;
  const pagination = getPagination(query);
  const filters = {
    from,
    to,
    deviceId: query.deviceId,
    userId: query.userId
  };

  const [result, summary] = await Promise.all([
    reminderLogsRepository.listReport(db, filters, pagination),
    reminderLogsRepository.getReportSummary(db, filters)
  ]);

  return {
    data: result.items.map(serializeReportItem),
    meta: {
      ...buildPaginationMeta({
        page: pagination.page,
        limit: pagination.limit,
        total: result.total
      }),
      summary: {
        totalReminders: summary.total_reminders,
        uniqueDevices: summary.unique_devices,
        periodFrom: from.toISOString(),
        periodTo: to.toISOString()
      }
    }
  };
}

module.exports = { getReminderReport };
