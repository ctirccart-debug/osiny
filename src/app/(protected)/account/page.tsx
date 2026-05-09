"use client";

import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { postForm } from "@/lib/client-api";

export default function AccountPage() {
  const [loading, setLoading] = useState(false);
  const [twoStep, setTwoStep] = useState(false);
  const [status, setStatus] = useState<{ subscriptionType: string; creditsRemaining: number; status: string; subscriptionEndsAt: string | null; throttle: number; email: string | null } | null>(null);

  useEffect(() => {
    async function load() {
      const response = await fetch("/api/account/status", { cache: "no-store" });
      const payload = await response.json();
      if (response.ok && payload.data) {
        setStatus(payload.data);
        setTwoStep(payload.data.twoStepEnabled ?? false);
      }
    }
    void load();
  }, []);

  async function toggleTwoStep() {
    const next = !twoStep;
    setTwoStep(next);
    const res = await fetch("/api/account/two-step", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: next }),
    });
    if (!res.ok) {
      setTwoStep(!next);
      toast.error("Failed to update");
    } else {
      toast.success(next ? "2FA enabled" : "2FA disabled");
    }
  }

  const [emailInput, setEmailInput] = useState("");
  const [emailMasked, setEmailMasked] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [emailStep, setEmailStep] = useState<"form" | "otp">("form");
  const [emailLoading, setEmailLoading] = useState(false);

  async function sendChangeEmailOtp() {
    if (!emailInput || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput)) {
      toast.error("Invalid email address"); return;
    }
    setEmailLoading(true);
    try {
      const formData = new FormData();
      formData.set("email", emailInput);
      const res = await fetch("/api/account/change-email/request", { method: "POST", body: formData });
      const json = await res.json();
      if (json.data?.sent && json.data?.maskedEmail) {
        setEmailMasked(json.data.maskedEmail);
        setEmailStep("otp");
        toast.success("OTP sent");
      } else {
        toast.error(json.message || "Failed to send OTP");
      }
    } catch {
      toast.error("Failed to send OTP");
    } finally {
      setEmailLoading(false);
    }
  }

  async function verifyChangeEmailOtp() {
    setEmailLoading(true);
    try {
      const formData = new FormData();
      formData.set("otp", emailOtp);
      const res = await fetch("/api/account/change-email/verify", { method: "POST", body: formData });
      const json = await res.json();
      if (json.data?.success) {
        toast.success("Email updated");
        setEmailInput("");
        setEmailOtp("");
        setEmailStep("form");
        setStatus(prev => prev ? { ...prev, email: emailInput.toLowerCase() } : prev);
      } else {
        toast.error(json.message || "Invalid OTP");
      }
    } catch {
      toast.error("OTP verification failed");
    } finally {
      setEmailLoading(false);
    }
  }

  const expiryLabel = status?.subscriptionEndsAt ? new Date(status.subscriptionEndsAt).toLocaleDateString() : "No expiry";

  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [pwOtp, setPwOtp] = useState("");
  const [pwStep, setPwStep] = useState<"form" | "otp">("form");
  const [pwLoading, setPwLoading] = useState(false);

  async function sendChangePwOtp() {
    if (pwNew.length < 6) { toast.error("New password must be at least 6 characters"); return; }
    if (pwNew !== pwConfirm) { toast.error("Passwords do not match"); return; }
    setPwLoading(true);
    try {
      const formData = new FormData();
      formData.set("currentPassword", pwCurrent);
      formData.set("newPassword", pwNew);
      formData.set("confirmPassword", pwConfirm);
      const res = await fetch("/api/account/change-password/request", { method: "POST", body: formData });
      const json = await res.json();
      if (json.data?.sent) {
        setPwStep("otp");
        toast.success("OTP sent to your email");
      } else {
        toast.error(json.message || "Failed to send OTP");
      }
    } catch {
      toast.error("Failed to send OTP");
    } finally {
      setPwLoading(false);
    }
  }

  async function verifyChangePwOtp() {
    setPwLoading(true);
    try {
      const formData = new FormData();
      formData.set("otp", pwOtp);
      const res = await fetch("/api/account/change-password/verify", { method: "POST", body: formData });
      const json = await res.json();
      if (json.data?.success) {
        toast.success("Password updated");
        setPwCurrent("");
        setPwNew("");
        setPwConfirm("");
        setPwOtp("");
        setPwStep("form");
      } else {
        toast.error(json.message || "Invalid OTP");
      }
    } catch {
      toast.error("OTP verification failed");
    } finally {
      setPwLoading(false);
    }
  }
  return (
    <div className="space-y-4">
      <Card className="max-w-xl">
        <CardHeader><CardTitle>Account Status</CardTitle></CardHeader>
        <CardContent className="grid gap-2 text-sm sm:grid-cols-2">
          <p>Plan: <span className="font-medium">{status?.subscriptionType ?? "-"}</span></p>
          <p>Credits: <span className="font-medium">{status?.creditsRemaining ?? "-"}</span></p>
          <p>Status: <span className="font-medium">{status?.status ?? "-"}</span></p>
          <p>Expiry: <span className="font-medium">{expiryLabel}</span></p>
          <p>Cooldown: <span className="font-medium">{status?.throttle ?? "-"}s</span></p>
        </CardContent>
      </Card>
      <Card className="max-w-xl">
        <CardHeader><CardTitle>Two-Step Verification</CardTitle></CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Require OTP on login</p>
            <div
              role="button"
              tabIndex={0}
              onClick={toggleTwoStep}
              className={`h-7 w-12 cursor-pointer rounded-full transition-colors ${twoStep ? "bg-green-500" : "bg-zinc-700"}`}
            >
              <div className={`h-7 w-7 rounded-full bg-white transition-transform ${twoStep ? "translate-x-5" : "translate-x-0"}`} />
            </div>
          </div>
        </CardContent>
      </Card>
      <Card className="max-w-xl">
        <CardHeader><CardTitle>Email Settings</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {status?.email ? (
            <p className="text-sm text-muted-foreground">Current: {status.email}</p>
          ) : (
            <p className="text-sm text-muted-foreground">No email set</p>
          )}
          {emailStep === "form" ? (
            <>
              <Input value={emailInput} onChange={e => setEmailInput(e.target.value)} type="email" placeholder={status?.email ? "New email address" : "Email address"} />
              <Button disabled={emailLoading} onClick={sendChangeEmailOtp}>{emailLoading ? "SENDING..." : "SEND OTP"}</Button>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">OTP sent to {emailMasked}</p>
              <Input value={emailOtp} onChange={e => setEmailOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6 digit OTP" />
              <Button disabled={emailLoading} onClick={verifyChangeEmailOtp}>{emailLoading ? "VERIFYING..." : "VERIFY & SAVE EMAIL"}</Button>
              <button type="button" onClick={() => { setEmailStep("form"); setEmailOtp(""); }} className="text-sm text-muted-foreground hover:text-foreground">BACK</button>
            </>
          )}
        </CardContent>
      </Card>
      <Card className="max-w-xl">
        <CardHeader><CardTitle>Change Password</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {pwStep === "form" ? (
            <>
              <Input value={pwCurrent} onChange={e => setPwCurrent(e.target.value)} type="password" placeholder="Current password" />
              <Input value={pwNew} onChange={e => setPwNew(e.target.value)} type="password" placeholder="New password" />
              <Input value={pwConfirm} onChange={e => setPwConfirm(e.target.value)} type="password" placeholder="Confirm password" />
              <Button disabled={pwLoading} onClick={sendChangePwOtp}>{pwLoading ? "SENDING..." : "SEND OTP"}</Button>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">OTP sent to your email. Enter it below.</p>
              <Input value={pwOtp} onChange={e => setPwOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6 digit OTP" />
              <Button disabled={pwLoading} onClick={verifyChangePwOtp}>{pwLoading ? "VERIFYING..." : "VERIFY & UPDATE PASSWORD"}</Button>
              <button type="button" onClick={() => { setPwStep("form"); setPwOtp(""); }} className="text-sm text-muted-foreground hover:text-foreground">BACK</button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
