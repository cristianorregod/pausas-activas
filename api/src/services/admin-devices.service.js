const devicesRepository = require('../repositories/devices.repository');
const { buildPaginationMeta, getPagination } = require('../lib/pagination');

function serializeDevice(device) {
  return {
    id: device.id,
    machineName: device.machine_name,
    ipAddress: device.ip_address,
    appVersion: device.app_version,
    lastSeen: device.last_seen,
    status: device.status,
    user: {
      id: device.user_id,
      username: device.username,
      email: device.email
    },
    createdAt: device.created_at
  };
}

async function listDevices(db, query) {
  const pagination = getPagination(query);
  const result = await devicesRepository.listAdmin(db, {
    status: query.status,
    userId: query.userId,
    ...pagination
  });

  return {
    data: result.items.map(serializeDevice),
    meta: buildPaginationMeta({
      page: pagination.page,
      limit: pagination.limit,
      total: result.total
    })
  };
}

module.exports = { listDevices };
