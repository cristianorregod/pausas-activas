function getPagination({ page = 1, limit = 20 }) {
  const safePage = Math.max(1, page);
  const safeLimit = Math.max(1, limit);

  return {
    page: safePage,
    limit: safeLimit,
    offset: (safePage - 1) * safeLimit
  };
}

function buildPaginationMeta({ page, limit, total }) {
  return {
    pagination: {
      page,
      limit,
      total
    }
  };
}

module.exports = {
  getPagination,
  buildPaginationMeta
};
