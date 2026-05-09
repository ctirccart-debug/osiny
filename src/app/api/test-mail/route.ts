import { NextResponse } from "next/server";

import { sendMail } from "@/lib/mail";

export async function GET() {
  await sendMail(
    "techyxcorp@gmail.com",
    "Test OTP",
    "Mail system working."
  );

  return NextResponse.json({
    success: true,
  });
}
