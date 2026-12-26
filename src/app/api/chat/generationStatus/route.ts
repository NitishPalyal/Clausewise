import { errorResponse } from "@/lib/helper/errorResponse.helper";
import { getMessageSchema } from "@/schema/chatApi.schema";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import * as ChatRepo from "@/repository/chat/chat.repository";
import { prisma } from "@/lib/prisma";
import type { APIResponse } from "@/shared/types";

export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return errorResponse("Unauthorized", "UNAUTHORIZED", 401);
  }

  const result = getMessageSchema.safeParse({
    chatId: request.nextUrl.searchParams.get("chatId"),
  });
  if (!result.success) {
    return errorResponse("Invalid request data", "INVALID_REQUEST_DATA", 400);
  }

  const chat = await ChatRepo.findChat(result.data.chatId, userId);
  if (!chat) {
    return errorResponse("Chat not found", "CHAT_NOT_FOUND", 404);
  }

  const generation = await prisma.chatGeneration.findFirst({
    where: { chatId: chat.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      messageId: true,
      status: true,
      currentStage: true,
      progressMessage: true,
      errorMessage: true,
    },
  });

  let message = null;
  if (generation?.status === "COMPLETED" && generation.messageId) {
    message = await prisma.message.findFirst({
      where: { id: generation.messageId },
      select: { id: true, content: true, citations: true, timestamp: true },
    });
  }

  const response: APIResponse<{
    generation:
      (NonNullable<typeof generation> & { message: typeof message }) | null;
  }> = {
    success: true,
    message: "Chat generation status retrieved successfully",
    data: {
      generation: generation ? { ...generation, message } : null,
    },
  };

  return NextResponse.json(response, { status: 200 });
}
