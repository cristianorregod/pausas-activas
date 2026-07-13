const { z } = require('zod');
const { machineNameSchema, appVersionSchema, ipAddressSchema } = require('./auth.schemas');

const deviceIdSchema = z.string().uuid();

const registerSchema = z.object({
  machineName: machineNameSchema,
  appVersion: appVersionSchema,
  ipAddress: ipAddressSchema
});

const heartbeatSchema = z.object({
  deviceId: deviceIdSchema,
  appVersion: appVersionSchema
});

module.exports = { registerSchema, heartbeatSchema, deviceIdSchema };
