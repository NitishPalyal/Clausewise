-- CreateEnum
CREATE TYPE "GenerationStatus" AS ENUM ('QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateTable
CREATE TABLE "ChatGeneration" (
    "id" TEXT NOT NULL,
    "chatId" TEXT NOT NULL,
    "status" "GenerationStatus" NOT NULL DEFAULT 'QUEUED',
    "currentStage" TEXT,
    "progressMessage" TEXT,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChatGeneration_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ChatGeneration_chatId_status_idx" ON "ChatGeneration"("chatId", "status");

-- AddForeignKey
ALTER TABLE "ChatGeneration" ADD CONSTRAINT "ChatGeneration_chatId_fkey" FOREIGN KEY ("chatId") REFERENCES "Chat"("id") ON DELETE CASCADE ON UPDATE CASCADE;
