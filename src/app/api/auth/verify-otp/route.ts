import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

import { signAuthToken } from "@/lib/token";

export async function POST(
  request: Request,
) {
  try {
    const formData =
      await request.formData();

    const userId = String(
      formData.get("userId") ||
        "",
    );

    const otp = String(
      formData.get("otp") || "",
    );

    console.log(
      "[VERIFY OTP]",
      {
        userId,
        otp,
      },
    );

    const user =
      await prisma.user.findUnique({
        where: { id: userId },
      });

    if (!user) {
      return NextResponse.json(
        {
          message:
            "User not found",
        },
        { status: 404 },
      );
    }

    if (
      !user.emailOtp ||
      user.emailOtp !== otp
    ) {
      return NextResponse.json(
        {
          message:
            "Invalid OTP",
        },
        { status: 401 },
      );
    }

    if (
      !user.emailOtpExpiresAt ||
      user.emailOtpExpiresAt <
        new Date()
    ) {
      return NextResponse.json(
        {
          message:
            "OTP expired",
        },
        { status: 401 },
      );
    }

    const token =
      await signAuthToken({
        userId: user.id,
        loginId: user.loginId,
        role: user.role,
      });

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailOtp: null,
        emailOtpExpiresAt:
          null,
        emailOtpAttempts: 0,
      },
    });

    const response =
      NextResponse.json({
        loggedIn: true,
      });

    response.cookies.set(
      "session_token",
      token,
      {
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        path: "/",
      },
    );

    return response;
  } catch (error) {
    console.error(
      "[VERIFY OTP ERROR]",
      error,
    );

    return NextResponse.json(
      {
        message:
          "Server error",
      },
      { status: 500 },
    );
  }
}
