import { prisma } from "../db";
import bcrypt from "bcryptjs";

async function main() {
  const pw = await bcrypt.hash("password123", 10);

  const alice = await prisma.user.upsert({
    where: { email: "alice@example.com" },
    update: {},
    create: { name: "Alice", email: "alice@example.com", password: pw },
  });
  const bob = await prisma.user.upsert({
    where: { email: "bob@example.com" },
    update: {},
    create: { name: "Bob", email: "bob@example.com", password: pw },
  });

  const now = new Date();
  const t1 = new Date(now.getTime() + 60 * 60 * 1000);
  const t2 = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  const t3 = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const t4 = new Date(now.getTime() + 25 * 60 * 60 * 1000);

  await prisma.event.createMany({
    data: [
      { title: "Team Meeting", startTime: t1, endTime: t2, status: "SWAPPABLE", ownerId: alice.id },
      { title: "Focus Block", startTime: t3, endTime: t4, status: "SWAPPABLE", ownerId: bob.id },
      { title: "Deep Work", startTime: t2, endTime: new Date(t2.getTime() + 3600000), status: "BUSY", ownerId: alice.id },
    ],
  });

  // Output convenience info
  process.stdout.write("Seeded users:\n");
  process.stdout.write(` - alice@example.com / password123 (id=${alice.id})\n`);
  process.stdout.write(` - bob@example.com / password123 (id=${bob.id})\n`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});
