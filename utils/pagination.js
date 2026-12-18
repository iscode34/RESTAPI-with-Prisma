const getPagination = ({ page = 1, limit = 10 }) => ({
  page,
  limit,
  skip: (page - 1) * limit,
  take: limit,
});

const buildPaginationMeta = (total, page, limit) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});

module.exports = { getPagination, buildPaginationMeta };
