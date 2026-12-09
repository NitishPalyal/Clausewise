import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { fetchHistory } from "@/repository/message/message.repository";

beforeAll(async () => {
  await prisma.$executeRaw`INSERT INTO "Tenant" VALUES ('t_tenant1','Test Tenant',now())`;
  await prisma.$executeRaw`INSERT INTO "User" VALUES ('t_user1','t_tenant1','t_clerk1','user1@test.com','MEMBER')`;

  await prisma.$executeRaw`INSERT INTO "Chat" VALUES ('t_chat_long','Long Chat','t_user1',now(),now())`;
  await prisma.$executeRaw`INSERT INTO "Chat" VALUES ('t_chat_short','Short Chat','t_user1',now(),now())`;
  await prisma.$executeRaw`INSERT INTO "Chat" VALUES ('t_chat_brand_new','Brand New Chat','t_user1',now(),now())`;

  // t_chat_long: 11 messages total. The oldest ("question 0") falls outside the
  // last-10 window fetchHistory keeps, so the kept window runs from "reply 1"
  // (oldest kept, index 0) to "reply 6" (newest, index 9).
  await prisma.$executeRaw`INSERT INTO "Message" VALUES ('t_msg01','t_chat_long','user','question 0',now() + interval '1 second',NULL)`;
  await prisma.$executeRaw`INSERT INTO "Message" VALUES ('t_msg02','t_chat_long','ai','reply 1',now() + interval '2 second',NULL)`;
  await prisma.$executeRaw`INSERT INTO "Message" VALUES ('t_msg03','t_chat_long','user','question 1',now() + interval '3 second',NULL)`;
  await prisma.$executeRaw`INSERT INTO "Message" VALUES ('t_msg04','t_chat_long','ai','reply 2',now() + interval '4 second',NULL)`;
  await prisma.$executeRaw`INSERT INTO "Message" VALUES ('t_msg05','t_chat_long','user','question 2',now() + interval '5 second',NULL)`;
  await prisma.$executeRaw`INSERT INTO "Message" VALUES ('t_msg06','t_chat_long','ai','reply 3',now() + interval '6 second',NULL)`;
  await prisma.$executeRaw`INSERT INTO "Message" VALUES ('t_msg07','t_chat_long','user','question 3',now() + interval '7 second',NULL)`;
  await prisma.$executeRaw`INSERT INTO "Message" VALUES ('t_msg08','t_chat_long','ai','reply 4',now() + interval '8 second',NULL)`;
  await prisma.$executeRaw`INSERT INTO "Message" VALUES ('t_msg09','t_chat_long','user','question 4',now() + interval '9 second',NULL)`;
  await prisma.$executeRaw`INSERT INTO "Message" VALUES ('t_msg10','t_chat_long','ai','reply 5',now() + interval '10 second',NULL)`;
  await prisma.$executeRaw`INSERT INTO "Message" VALUES ('t_msg11','t_chat_long','ai','reply 6',now() + interval '11 second',NULL)`;

  // t_chat_short: exactly the 2 messages the test expects back, in full.
  await prisma.$executeRaw`INSERT INTO "Message" VALUES ('t_msg12','t_chat_short','user','What torque for M8 bolts?',now() + interval '1 second',NULL)`;
  await prisma.$executeRaw`INSERT INTO "Message" VALUES ('t_msg13','t_chat_short','ai','Torque M8 bolts to 24 Nm.',now() + interval '2 second',NULL)`;

  // t_chat_brand_new: the chat exists, but deliberately has no messages.
});

afterAll(async () => {
  await prisma.$executeRaw`DELETE FROM "Message" WHERE "chatId" LIKE 't\\_%'`;
  await prisma.$executeRaw`DELETE FROM "Chat" WHERE id LIKE 't\\_%'`;
  await prisma.$executeRaw`DELETE FROM "User" WHERE id = 't_user1'`;
  await prisma.$executeRaw`DELETE FROM "Tenant" WHERE id = 't_tenant1'`;
  await prisma.$disconnect();
});

describe("fetchHistory", () => {
  it("returns only the last 10 messages, oldest to newest, for a chat with more than 10", async () => {
    const history = await fetchHistory("t_chat_long");
    expect(history).toHaveLength(10);
    expect(history[0]!.content).toBe("reply 1"); // the 11th-from-newest message — correct cutoff
    expect(history[9]!.content).toBe("reply 6"); // most recent, correctly last, not first
  });

  it("returns all messages, not padded or errored, for a chat with fewer than 10", async () => {
    const history = await fetchHistory("t_chat_short");
    expect(history).toEqual([
      { role: "user", content: "What torque for M8 bolts?" },
      { role: "ai", content: "Torque M8 bolts to 24 Nm." },
    ]);
  });

  it("returns an empty array for a chat with no messages yet", async () => {
    expect(await fetchHistory("t_chat_brand_new")).toEqual([]);
  });
});
