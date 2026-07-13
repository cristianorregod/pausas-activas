const devicesRepository = require('../repositories/devices.repository');
const { notFound, forbidden } = require('../lib/errors');
const { camelizeRow } = require('../lib/case');

async function upsertDevice(db, userId, payload) {
  const lastSeen = new Date();
  const existingDevice = await devicesRepository.findByUserAndMachineName(db, userId, payload.machineName);
  const device = existingDevice
    ? await devicesRepository.updateById(db, existingDevice.id, {
        appVersion: payload.appVersion,
        ipAddress: payload.ipAddress,
        lastSeen
      })
    : await devicesRepository.create(db, {
        userId,
        machineName: payload.machineName,
        appVersion: payload.appVersion,
        ipAddress: payload.ipAddress,
        lastSeen
      });

  return {
    device,
    created: !existingDevice
  };
}

async function assertOwnedDevice(db, userId, deviceId) {
  const device = await devicesRepository.findById(db, deviceId);
  if (!device) {
    throw notFound('Device not found');
  }

  if (device.user_id !== userId) {
    throw forbidden('Device does not belong to the authenticated user');
  }

  return device;
}

async function heartbeat(db, userId, payload) {
  await assertOwnedDevice(db, userId, payload.deviceId);
  const result = await devicesRepository.touchHeartbeat(db, payload.deviceId, {
    appVersion: payload.appVersion,
    lastSeen: new Date()
  });
  return camelizeRow(result);
}

module.exports = { upsertDevice, assertOwnedDevice, heartbeat };
