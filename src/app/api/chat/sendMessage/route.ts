import { errorResponse } from "@/lib/helper/errorResponse.helper";
import { sendMessageSchema } from "@/schema/chatApi.schema";
import { auth, currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import * as ChatRepo from "@/repository/chat/chat.repository";
import * as MessageRepo from "@/repository/message/message.repository";
import { enqueueChatGeneration } from "@/lib/queue";
import { prisma } from "@/lib/prisma";
import { chatMessageRateLimiter, checkRateLimit } from "@/lib/rate-limit";

/** Saves the question and queues its answer so the browser can disconnect safely. */
export async function POST(request: NextRequest) {
  let generationId: string | undefined;

  try {
    const { userId, orgId, orgRole } = await auth();
    if (!userId) {
      return errorResponse("Unauthorized", "UNAUTHORIZED", 401);
    }

    const rateLimitResponse = await checkRateLimit(
      chatMessageRateLimiter,
      userId,
    );
    if (rateLimitResponse) return rateLimitResponse;

    const formData = await request.formData();
    const result = sendMessageSchema.safeParse({
      message: formData.get("message"),
      existingChatId: formData.get("existingChatId") ?? undefined,
      tenantId: formData.get("tenantId"),
    });
    if (!result.success) {
      return errorResponse("Invalid request data", "INVALID_REQUEST_DATA", 400);
    }

    const { message, existingChatId, tenantId } = result.data;
    if (!orgId || orgId !== tenantId) {
      return errorResponse(
        "Select the organization you want to use for this chat.",
        "FORBIDDEN",
        403,
      );
    }

    const localUser = await prisma.user.findUnique({
      where: { clerkUserId: userId },
      select: { tenantId: true },
    });

    if (!localUser) {
      const localTenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { id: true },
      });
      if (!localTenant) {
        return errorResponse(
          "The selected organization is not available yet. Try again shortly.",
          "TENANT_NOT_FOUND",
          404,
        );
      }

      const clerkUser = await currentUser();
      const email =
        clerkUser?.primaryEmailAddress?.emailAddress ??
        clerkUser?.emailAddresses[0]?.emailAddress;
      if (!email) {
        return errorResponse(
          "Your account needs an email address before you can start a chat.",
          "USER_EMAIL_REQUIRED",
          409,
        );
      }

      const syncedUser = await prisma.user.upsert({
        where: { clerkUserId: userId },
        update: {},
        create: {
          clerkUserId: userId,
          email,
          tenantId,
          role: orgRole === "org:admin" ? "MANAGER" : "MEMBER",
        },
        select: { tenantId: true },
      });

      if (syncedUser.tenantId !== tenantId) {
        return errorResponse(
          "You don't have access to the selected organization.",
          "FORBIDDEN",
          403,
        );
      }
    } else if (localUser.tenantId !== tenantId) {
      return errorResponse(
        "You don't have access to the selected organization.",
        "FORBIDDEN",
        403,
      );
    }

    let chatId = existingChatId;
    if (chatId) {
      const chat = await ChatRepo.findChat(chatId, userId);
      if (!chat) {
        return errorResponse("Chat not found", "CHAT_NOT_FOUND", 404);
      }
    } else {
      // A short question-based title avoids another AI request before the job is queued.
      const title = message
        .trim()
        .replace(/\s+/g, " ")
        .split(" ")
        .slice(0, 6)
        .join(" ");
      chatId = await ChatRepo.createChat(userId, title || "New Chat");
    }

    await MessageRepo.createMessage(chatId, "user", message);
    const generation = await prisma.chatGeneration.create({
      data: { chatId, status: "QUEUED" },
      select: { id: true },
    });
    generationId = generation.id;

    await enqueueChatGeneration({
      chatId,
      generationId,
      message,
      tenantId,
      userId,
    });

    return NextResponse.json({ chatId, generationId }, { status: 200 });
  } catch (error) {
    if (generationId) {
      await prisma.chatGeneration.update({
        where: { id: generationId },
        data: {
          status: "FAILED",
          errorMessage: "We couldn't start this answer. Please try again.",
        },
      });
    }

    console.error("Chat message API failed", error);
    return errorResponse(
      "We couldn't send your message right now. Please try again shortly.",
      "CHAT_SEND_FAILED",
      500,
    );
  }
}
