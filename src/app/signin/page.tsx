"use client";

import { useRef, useState } from "react";

export default function SigninPage() {
  const [loginId, setLoginId] =
    useState("");
  const [password, setPassword] =
    useState("");
  const [otp, setOtp] =
    useState("");
  const [userId, setUserId] =
    useState("");
  const [step, setStep] =
    useState<"login" | "otp" | "forgot">(
      "login",
    );
  const [loading, setLoading] =
    useState(false);

  const passwordRef =
    useRef<HTMLInputElement>(null);

  const [
    forgotLoginId,
    setForgotLoginId,
  ] = useState("");
  const [
    forgotUserId,
    setForgotUserId,
  ] = useState("");
  const [maskedEmail, setMaskedEmail] =
    useState("");
  const [forgotOtp, setForgotOtp] =
    useState("");
  const [forgotSubStep, setForgotSubStep] =
    useState<"loginId" | "otp">("loginId");

  async function login() {
    try {
      setLoading(true);

      const formData =
        new FormData();

      formData.set(
        "loginId",
        loginId,
      );

      formData.set(
        "password",
        password,
      );

      const response =
        await fetch(
          "/api/auth/login",
          {
            method: "POST",
            body: formData,
          },
        );

      const json =
        await response.json();

      if (
        json.requiresOtp ||
        json.data?.requiresOtp
      ) {
        setUserId(
          json.userId ||
            json.data?.userId ||
            "",
        );

        setStep("otp");

        return;
      }

      if (
        json.loggedIn ||
        json.data?.loggedIn
      ) {
        window.location.href =
          "/search";
      }
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp() {
    try {
      setLoading(true);

      const formData =
        new FormData();

      formData.set(
        "userId",
        userId,
      );

      formData.set(
        "otp",
        otp,
      );

      const response =
        await fetch(
          "/api/auth/verify-otp",
          {
            method: "POST",
            body: formData,
          },
        );

      const text =
        await response.text();

      let json: any = {};

      try {
        json = JSON.parse(
          text,
        );
      } catch {}

      if (
        json.loggedIn ||
        json.data?.loggedIn
      ) {
        window.location.href =
          "/search";

        return;
      }

      alert(
        json.message ||
          "OTP failed",
      );
    } catch (error) {
      console.error(
        "[OTP] ERROR",
        error,
      );

      alert(
        "OTP verification failed",
      );
    } finally {
      setLoading(false);
    }
  }

  async function sendForgotOtp() {
    try {
      setLoading(true);
      const formData = new FormData();
      formData.set("loginId", forgotLoginId);
      const response = await fetch(
        "/api/auth/forgot-password",
        {
          method: "POST",
          body: formData,
        },
      );
      const json = await response.json();
      const data = json.data ?? json;
      if (data.maskedEmail && data.userId) {
        setMaskedEmail(data.maskedEmail);
        setForgotUserId(data.userId);
        setForgotSubStep("otp");
      } else {
        alert("OTP sent");
      }
    } catch {
      alert("Failed to send OTP");
    } finally {
      setLoading(false);
    }
  }

  async function verifyForgotOtp() {
    try {
      setLoading(true);
      const formData = new FormData();
      formData.set("userId", forgotUserId);
      formData.set("otp", forgotOtp);
      const response = await fetch(
        "/api/auth/forgot-password/verify",
        {
          method: "POST",
          body: formData,
        },
      );
      const json = await response.json();
      if (json.loggedIn) {
        window.location.href = "/search";
      } else {
        alert(json.message || "Invalid OTP");
      }
    } catch {
      alert("OTP verification failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-black px-4">
      <div className="w-full max-w-md rounded-2xl border border-green-500/20 bg-black/70 p-8 shadow-[0_0_40px_rgba(34,197,94,0.15)] backdrop-blur-xl">
        <div className="mb-8 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.4em] text-green-500/70">
            OPS PANEL
          </p>
          <h1 className="mt-3 text-3xl font-black text-green-400">
            {step === "login"
              ? "ADMIN LOGIN"
              : step === "forgot"
                ? "FORGOT PASSWORD"
                : "VERIFY OTP"}
          </h1>
        </div>

        {step === "login" ? (
          <div className="space-y-4">
            <input
              value={loginId}
              onChange={(e) =>
                setLoginId(
                  e.target.value,
                )
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  passwordRef.current?.focus();
                }
              }}
              placeholder="Enter your email"
              className="w-full rounded-xl border border-green-500/20 bg-black/60 px-4 py-3 text-green-300 outline-none placeholder:text-green-700"
            />

            <input
              ref={passwordRef}
              value={password}
              onChange={(e) =>
                setPassword(
                  e.target.value,
                )
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void login();
                }
              }}
              type="password"
              placeholder="PASSWORD"
              className="w-full rounded-xl border border-green-500/20 bg-black/60 px-4 py-3 text-green-300 outline-none placeholder:text-green-700"
            />

            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                void login();
              }}
              className="w-full cursor-pointer rounded-xl border border-green-500/30 bg-green-500/10 py-3 text-center font-semibold text-green-300"
            >
              {loading
                ? "SIGNING IN..."
                : "SIGN IN"}
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                setStep("forgot");
                setForgotSubStep("loginId");
                setForgotLoginId("");
                setForgotOtp("");
              }}
              className="cursor-pointer text-center text-sm text-green-600 hover:text-green-400"
            >
              FORGOT PASSWORD?
            </div>
          </div>
        ) : step === "forgot" ? (
          <div className="space-y-4">
            {forgotSubStep === "loginId" ? (
              <>
                <input
                  value={forgotLoginId}
                  onChange={(e) =>
                    setForgotLoginId(
                      e.target.value,
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void sendForgotOtp();
                    }
                  }}
                  placeholder="Enter your email"
                  className="w-full rounded-xl border border-green-500/20 bg-black/60 px-4 py-3 text-green-300 outline-none placeholder:text-green-700"
                />

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    void sendForgotOtp();
                  }}
                  className="w-full cursor-pointer rounded-xl border border-green-500/30 bg-green-500/10 py-3 text-center font-semibold text-green-300"
                >
                  {loading
                    ? "SENDING..."
                    : "SEND OTP"}
                </div>
              </>
            ) : (
              <>
                <p className="text-center text-sm text-green-500">
                  OTP sent to {maskedEmail}
                </p>

                <input
                  value={forgotOtp}
                  onChange={(e) =>
                    setForgotOtp(
                      e.target.value
                        .replace(
                          /\D/g,
                          "",
                        )
                        .slice(
                          0,
                          6,
                        ),
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void verifyForgotOtp();
                    }
                  }}
                  placeholder="6 DIGIT OTP"
                  className="w-full rounded-xl border border-green-500/20 bg-black/60 px-4 py-3 text-center text-2xl tracking-[0.4em] text-green-300 outline-none placeholder:text-green-700"
                />

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    void verifyForgotOtp();
                  }}
                  className="w-full cursor-pointer rounded-xl border border-green-500/30 bg-green-500/10 py-3 text-center font-semibold text-green-300"
                >
                  {loading
                    ? "VERIFYING..."
                    : "VERIFY & LOGIN"}
                </div>
              </>
            )}

            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                setStep("login");
              }}
              className="cursor-pointer text-center text-sm text-green-600 hover:text-green-400"
            >
              BACK TO LOGIN
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <input
              value={otp}
              onChange={(e) =>
                setOtp(
                  e.target.value
                    .replace(
                      /\D/g,
                      "",
                    )
                    .slice(0, 6),
                )
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void verifyOtp();
                }
              }}
              placeholder="6 DIGIT OTP"
              className="w-full rounded-xl border border-green-500/20 bg-black/60 px-4 py-3 text-center text-2xl tracking-[0.4em] text-green-300 outline-none placeholder:text-green-700"
            />

            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                void verifyOtp();
              }}
              className="w-full cursor-pointer rounded-xl border border-green-500/30 bg-green-500/10 py-3 text-center font-semibold text-green-300"
            >
              {loading
                ? "VERIFYING..."
                : "VERIFY OTP"}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
