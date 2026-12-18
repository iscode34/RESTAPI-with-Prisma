const prisma = require("../prisma/client");
const { BadRequestError, NotFoundError, ConflictError } = require("../utils/errors");
const { getPagination, buildPaginationMeta } = require("../utils/pagination");

const LOAN_INCLUDE = {
  book: {
    select: { id: true, isbn: true, title: true, author: true, stock: true },
  },
  member: {
    select: { id: true, name: true, email: true },
  },
};

const LOAN_PERIOD_MS = 14 * 24 * 60 * 60 * 1000;

const listLoans = async (query) => {
  const { page, limit, skip, take } = getPagination(query);

  let where = {};
  if (query.status === "active") where = { returnedAt: null };
  if (query.status === "returned") where = { returnedAt: { not: null } };

  const [data, total] = await Promise.all([
    prisma.loan.findMany({
      where,
      include: LOAN_INCLUDE,
      orderBy: { id: "asc" },
      skip,
      take,
    }),
    prisma.loan.count({ where }),
  ]);

  return { data, meta: buildPaginationMeta(total, page, limit) };
};

const getLoanById = async (id) => {
  const loan = await prisma.loan.findUnique({ where: { id }, include: LOAN_INCLUDE });
  if (!loan) {
    throw new NotFoundError("Loan not found", "LOAN_NOT_FOUND");
  }
  return loan;
};

// Creating a loan and lowering stock must be one atomic operation.
const createLoan = async (data) => {
  const now = new Date();
  const dueAt = data.dueAt ?? new Date(now.getTime() + LOAN_PERIOD_MS);

  if (dueAt.getTime() <= now.getTime()) {
    throw new BadRequestError("dueAt must be in the future", "INVALID_DUE_DATE");
  }

  const [book, member] = await Promise.all([
    prisma.book.findUnique({ where: { id: data.bookId } }),
    prisma.member.findUnique({ where: { id: data.memberId } }),
  ]);

  if (!book) {
    throw new NotFoundError("Book not found", "BOOK_NOT_FOUND");
  }
  if (!member) {
    throw new NotFoundError("Member not found", "MEMBER_NOT_FOUND");
  }

  return prisma.$transaction(async (tx) => {
    // Conditional update prevents two requests from borrowing the last copy.
    const { count } = await tx.book.updateMany({
      where: { id: data.bookId, stock: { gt: 0 } },
      data: { stock: { decrement: 1 } },
    });

    if (count === 0) {
      throw new ConflictError("Book is out of stock", "BOOK_OUT_OF_STOCK");
    }

    return tx.loan.create({
      data: {
        bookId: data.bookId,
        memberId: data.memberId,
        borrowedAt: now,
        dueAt,
      },
      include: LOAN_INCLUDE,
    });
  });
};

// PUT /loans/:id can move the due date or mark the loan as returned.
// Returning a book also restores its stock in the same transaction.
const updateLoan = async (id, data) => {
  return prisma.$transaction(async (tx) => {
    const loan = await tx.loan.findUnique({ where: { id } });

    if (!loan) {
      throw new NotFoundError("Loan not found", "LOAN_NOT_FOUND");
    }
    if (loan.returnedAt) {
      throw new BadRequestError("Loan has already been returned", "LOAN_ALREADY_RETURNED");
    }

    const changes = {};

    if (data.dueAt !== undefined) {
      if (data.dueAt.getTime() <= loan.borrowedAt.getTime()) {
        throw new BadRequestError("dueAt must be after borrowedAt", "INVALID_DUE_DATE");
      }
      changes.dueAt = data.dueAt;
    }

    if (data.returnedAt !== undefined) {
      if (data.returnedAt.getTime() < loan.borrowedAt.getTime()) {
        throw new BadRequestError("returnedAt cannot be before borrowedAt", "INVALID_RETURN_DATE");
      }
      if (data.returnedAt.getTime() > Date.now()) {
        throw new BadRequestError("returnedAt cannot be in the future", "INVALID_RETURN_DATE");
      }

      changes.returnedAt = data.returnedAt;
      await tx.book.update({
        where: { id: loan.bookId },
        data: { stock: { increment: 1 } },
      });
    }

    return tx.loan.update({
      where: { id },
      data: changes,
      include: LOAN_INCLUDE,
    });
  });
};

// Deleting an active loan cancels the borrow, so stock is restored first.
const deleteLoan = async (id) => {
  return prisma.$transaction(async (tx) => {
    const loan = await tx.loan.findUnique({ where: { id } });

    if (!loan) {
      throw new NotFoundError("Loan not found", "LOAN_NOT_FOUND");
    }

    if (!loan.returnedAt) {
      await tx.book.update({
        where: { id: loan.bookId },
        data: { stock: { increment: 1 } },
      });
    }

    return tx.loan.delete({ where: { id }, include: LOAN_INCLUDE });
  });
};

module.exports = {
  listLoans,
  getLoanById,
  createLoan,
  updateLoan,
  deleteLoan,
};
