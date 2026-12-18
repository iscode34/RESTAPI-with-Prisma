const prisma = require("./client");

const DAY_MS = 24 * 60 * 60 * 1000;
const daysFromNow = (days) => new Date(Date.now() + days * DAY_MS);

const books = [
  { id: 1, isbn: "9789793062792", title: "Laskar Pelangi", author: "Andrea Hirata", stock: 3 },
  { id: 2, isbn: "9789799731234", title: "Bumi Manusia", author: "Pramoedya Ananta Toer", stock: 4 },
  { id: 3, isbn: "9786024246941", title: "Filosofi Teras", author: "Henry Manampiring", stock: 2 },
  { id: 4, isbn: "9786020000001", title: "Belajar Node.js dan Express", author: "Tim Nusa Putra", stock: 5 },
  { id: 5, isbn: "9786020000002", title: "Prisma ORM untuk Pemula", author: "Rifqi Aulia", stock: 1 },
];

const members = [
  { id: 1, name: "Budi Santoso", email: "budi@example.com", phone: "081234567890" },
  { id: 2, name: "Siti Aminah", email: "siti@example.com", phone: "081298765432" },
  { id: 3, name: "Rizky Pratama", email: "rizky@example.com", phone: "085612345678" },
  { id: 4, name: "Dewi Lestari", email: "dewi@example.com", phone: null },
];

async function main() {
  await prisma.$transaction(async (tx) => {
    // The seed is a clean development reset, so it always produces consistent stock.
    await tx.loan.deleteMany();
    await tx.member.deleteMany();
    await tx.book.deleteMany();

    const createdBooks = [];
    for (const book of books) {
      createdBooks.push(await tx.book.create({ data: book }));
    }

    const createdMembers = [];
    for (const member of members) {
      createdMembers.push(await tx.member.create({ data: member }));
    }

    // One active loan: book 1 has 3 copies, so stock becomes 2.
    await tx.loan.create({
      data: {
        id: 1,
        bookId: createdBooks[0].id,
        memberId: createdMembers[0].id,
        borrowedAt: daysFromNow(-2),
        dueAt: daysFromNow(12),
      },
    });
    await tx.book.update({
      where: { id: createdBooks[0].id },
      data: { stock: { decrement: 1 } },
    });

    // One completed loan: stock is unchanged because the copy was returned.
    await tx.loan.create({
      data: {
        id: 2,
        bookId: createdBooks[1].id,
        memberId: createdMembers[1].id,
        borrowedAt: daysFromNow(-20),
        dueAt: daysFromNow(-6),
        returnedAt: daysFromNow(-5),
      },
    });
  });

  console.log(`Seeded ${books.length} books, ${members.length} members, and 2 loans.`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
