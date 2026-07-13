const { z } = require('zod');

const emailSchema = z.string().trim().email();
const ipAddressSchema = z.string().trim().min(1).max(100);
const machineNameSchema = z.string().trim().min(1).max(150);
const appVersionSchema = z.string().trim().min(1).max(50);

const registerDeviceSchema = z.object({
  email: emailSchema,
  machineName: machineNameSchema,
  appVersion: appVersionSchema,
  ipAddress: ipAddressSchema.optional()
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(255)
});

const refreshSchema = z.object({
  refreshToken: z.string().trim().min(1)
});

module.exports = {
  registerDeviceSchema,
  loginSchema,
  refreshSchema,
  emailSchema,
  machineNameSchema,
  appVersionSchema,
  ipAddressSchema
};
