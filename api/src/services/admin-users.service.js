const usersRepository = require('../repositories/users.repository');
const { hashPassword } = require('../lib/passwords');
const { buildPaginationMeta, getPagination } = require('../lib/pagination');
const { conflict, notFound } = require('../lib/errors');

function serializeUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    isActive: user.is_active,
    createdAt: user.created_at,
    updatedAt: user.updated_at
  };
}

async function assertUniqueUserFields(db, { email, username }, excludedUserId = null) {
  if (email) {
    const existingEmail = await usersRepository.findByEmail(db, email);
    if (existingEmail && existingEmail.id !== excludedUserId) {
      throw conflict('Email already exists');
    }
  }

  if (username) {
    const existingUsername = await usersRepository.findByUsername(db, username);
    if (existingUsername && existingUsername.id !== excludedUserId) {
      throw conflict('Username already exists');
    }
  }
}

async function listUsers(db, query) {
  const pagination = getPagination(query);
  const result = await usersRepository.list(db, pagination);

  return {
    data: result.items.map(serializeUser),
    meta: buildPaginationMeta({
      page: pagination.page,
      limit: pagination.limit,
      total: result.total
    })
  };
}

async function createUser(db, payload) {
  await assertUniqueUserFields(db, payload);
  const passwordHash = await hashPassword(payload.password);
  const user = await usersRepository.create(db, {
    username: payload.username,
    email: payload.email,
    passwordHash,
    role: payload.role,
    isActive: true
  });

  return serializeUser(user);
}

async function updateUser(db, adminUserId, userId, payload) {
  const existing = await usersRepository.findById(db, userId);
  if (!existing) {
    throw notFound('User not found');
  }

  if (payload.email && payload.email.toLowerCase() !== existing.email.toLowerCase()) {
    throw conflict('Email cannot be changed');
  }

  if (payload.isActive === false && adminUserId === userId) {
    throw conflict('Admin cannot deactivate their own account');
  }

  await assertUniqueUserFields(db, {
    username: payload.username
  }, userId);

  const updated = await usersRepository.update(db, userId, {
    username: payload.username,
    role: payload.role,
    isActive: payload.isActive
  });

  return serializeUser(updated);
}

async function deleteUser(db, adminUserId, userId) {
  const existing = await usersRepository.findById(db, userId);
  if (!existing) {
    throw notFound('User not found');
  }

  if (adminUserId === userId) {
    throw conflict('Admin cannot delete their own account');
  }

  await usersRepository.deactivate(db, userId);
}

module.exports = {
  listUsers,
  createUser,
  updateUser,
  deleteUser
};
