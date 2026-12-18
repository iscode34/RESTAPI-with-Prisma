const prisma = require("../prisma/client");
const { NotFoundError } = require("../utils/errors");
const { getPagination, buildPaginationMeta } = require("../utils/pagination");

const listMembers = async (query) => {
  const { page, limit, skip, take } = getPagination(query);
  const search = query.q?.trim();

  const where = search
    ? {
        OR: [
          { name: { contains: search } },
          { email: { contains: search } },
        ],
      }
    : {};

  const [data, total] = await Promise.all([
    prisma.member.findMany({ where, orderBy: { id: "asc" }, skip, take }),
    prisma.member.count({ where }),
  ]);

  return { data, meta: buildPaginationMeta(total, page, limit) };
};

const getMemberById = async (id) => {
  const member = await prisma.member.findUnique({ where: { id } });
  if (!member) {
    throw new NotFoundError("Member not found", "MEMBER_NOT_FOUND");
  }
  return member;
};

const createMember = async (data) => {
  return prisma.member.create({
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone ?? null,
    },
  });
};

const updateMember = async (id, data) => {
  try {
    return await prisma.member.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
      },
    });
  } catch (error) {
    if (error.code === "P2025") {
      throw new NotFoundError("Member not found", "MEMBER_NOT_FOUND");
    }
    throw error;
  }
};

const deleteMember = async (id) => {
  try {
    return await prisma.member.delete({ where: { id } });
  } catch (error) {
    if (error.code === "P2025") {
      throw new NotFoundError("Member not found", "MEMBER_NOT_FOUND");
    }
    throw error;
  }
};

module.exports = {
  listMembers,
  getMemberById,
  createMember,
  updateMember,
  deleteMember,
};
