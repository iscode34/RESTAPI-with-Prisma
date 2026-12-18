const prisma = require("../prisma/client");
const { NotFoundError } = require("../utils/errors");
const { getPagination, buildPaginationMeta } = require("../utils/pagination");

const listBooks = async (query) => {
  const { page, limit, skip, take } = getPagination(query);
  const search = query.q?.trim();

  const where = search
    ? {
        OR: [
          { title: { contains: search } },
          { author: { contains: search } },
          { isbn: { contains: search } },
        ],
      }
    : {};

  const [data, total] = await Promise.all([
    prisma.book.findMany({ where, orderBy: { id: "asc" }, skip, take }),
    prisma.book.count({ where }),
  ]);

  return { data, meta: buildPaginationMeta(total, page, limit) };
};

const getBookById = async (id) => {
  const book = await prisma.book.findUnique({ where: { id } });
  if (!book) {
    throw new NotFoundError("Book not found", "BOOK_NOT_FOUND");
  }
  return book;
};

const createBook = async (data) => {
  return prisma.book.create({
    data: {
      isbn: data.isbn,
      title: data.title,
      author: data.author,
      stock: data.stock ?? 1,
    },
  });
};

const updateBook = async (id, data) => {
  try {
    return await prisma.book.update({ where: { id }, data });
  } catch (error) {
    if (error.code === "P2025") {
      throw new NotFoundError("Book not found", "BOOK_NOT_FOUND");
    }
    throw error;
  }
};

const deleteBook = async (id) => {
  try {
    return await prisma.book.delete({ where: { id } });
  } catch (error) {
    if (error.code === "P2025") {
      throw new NotFoundError("Book not found", "BOOK_NOT_FOUND");
    }
    throw error;
  }
};

module.exports = {
  listBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
};
