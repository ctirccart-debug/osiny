-- CreateEnum
CREATE TYPE "SubscriptionType" AS ENUM ('CREDIT', 'MONTHLY', 'CUSTOM_DAYS', 'LIFETIME');

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'USER');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'DISABLED');

-- CreateEnum
CREATE TYPE "QueryType" AS ENUM ('MOBILE', 'RATION', 'UNKNOWN');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "loginId" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "subscriptionType" "SubscriptionType" NOT NULL DEFAULT 'CREDIT',
    "creditsRemaining" INTEGER NOT NULL DEFAULT 0,
    "subscriptionStartsAt" TIMESTAMP(3),
    "subscriptionEndsAt" TIMESTAMP(3),
    "subscriptionDays" INTEGER,
    "monthlyPlanMonths" INTEGER,
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "telegramId" TEXT,
    "telegramUsername" TEXT,
    "telegramVerified" BOOLEAN NOT NULL DEFAULT false,
    "telegramLinkCode" TEXT,
    "telegramLinkedAt" TIMESTAMP(3),
    "telegramPendingCode" TEXT,
    "telegramPendingAttempts" INTEGER NOT NULL DEFAULT 0,
    "telegramOtp" TEXT,
    "telegramOtpExpiresAt" TIMESTAMP(3),
    "email" TEXT,
    "emailOtp" TEXT,
    "emailOtpExpiresAt" TIMESTAMP(3),
    "emailOtpAttempts" INTEGER NOT NULL DEFAULT 0,
    "twoStepEnabled" BOOLEAN NOT NULL DEFAULT false,
    "pendingPasswordHash" TEXT,
    "pendingEmail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SearchLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "query" TEXT NOT NULL,
    "queryType" "QueryType" NOT NULL,
    "success" BOOLEAN NOT NULL,
    "responseTime" INTEGER NOT NULL,
    "providerStatus" TEXT NOT NULL,
    "normalizedType" TEXT,
    "cooldownApplied" BOOLEAN NOT NULL DEFAULT false,
    "creditsConsumed" INTEGER NOT NULL DEFAULT 0,
    "ipAddress" TEXT,
    "searchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SearchLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Settings" (
    "id" TEXT NOT NULL,
    "defaultThrottle" INTEGER NOT NULL DEFAULT 10,
    "maintenanceMode" BOOLEAN NOT NULL DEFAULT false,
    "globalCooldownSeconds" INTEGER NOT NULL DEFAULT 10,
    "maxSearchesPerMinute" INTEGER NOT NULL DEFAULT 30,
    "maxFailedSearchesPerMinute" INTEGER NOT NULL DEFAULT 10,

    CONSTRAINT "Settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MappingPreset" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "queryType" "QueryType" NOT NULL,
    "demoQuery" TEXT NOT NULL,
    "mappingJson" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MappingPreset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_loginId_key" ON "User"("loginId");

-- AddForeignKey
ALTER TABLE "SearchLog" ADD CONSTRAINT "SearchLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

