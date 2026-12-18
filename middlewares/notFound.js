const { NotFoundError } = require("../utils/errors");

const notFound = (req, res, next) => {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} was not found`, "ROUTE_NOT_FOUND"));
};

module.exports = notFound;
