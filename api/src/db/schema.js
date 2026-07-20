const SCHEMA_NAME_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

function assertValidSchemaName(schemaName) {
  if (!SCHEMA_NAME_PATTERN.test(schemaName)) {
    throw new Error('DATABASE_SCHEMA must be a valid PostgreSQL identifier');
  }
}

function quoteIdentifier(identifier) {
  assertValidSchemaName(identifier);
  return `"${identifier.replace(/"/g, '""')}"`;
}

module.exports = { assertValidSchemaName, quoteIdentifier };
