"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { ArrowLeft, KeyRound, MailCheck, RefreshCw } from "lucide-react";
import { verifyResetOtpAction } from "@/server/auth/reset-actions";
import { initialVerifyOtpState } from "@/server/auth/types";

type ForgotPasswordFormProps = {
  initialHasActiveOtp: boolean;
  initialResendAvailableAt: number | null;
  maskedRecipient: string | null;
  initialConfigError: string | null;
  sessionExpired?: boolean;
};

type SendStatus = "idle" | "sending" | "sent" | "error";

export default function ForgotPasswordForm({
  initialHasActiveOtp,
  initialResendAvailableAt,
  maskedRecipient,
  initialConfigError,
  sessionExpired = false,
}: ForgotPasswordFormProps) {
  const [verifyState, verifyAction, verifyPending] = useActionState(
    verifyResetOtpAction,
    initialVerifyOtpState
  );

  const [sendStatus, setSendStatus] = useState<SendStatus>(() => {
    if (initialConfigError) return "error";
    if (initialHasActiveOtp) return "sent";
    if (!sessionExpired) return "sending";
    return "idle";
  });
  const [sendMessage, setSendMessage] = useState<string>(() => {
    if (initialHasActiveOtp && maskedRecipient) {
      return `An OTP has already been sent to ${maskedRecipient}. Enter it below or resend when available.`;
    }
    return "";
  });
  const [sendError, setSendError] = useState<string>(() => initialConfigError ?? "");
  const [resendAvailableAt, setResendAvailableAt] = useState<number | null>(
    initialResendAvailableAt
  );
  const [lastAction, setLastAction] = useState<"send" | "verify">("send");
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (initialHasActiveOtp || sessionExpired || initialConfigError) return;
    let cancelled = false;

    async function sendInitialOtp() {
      try {
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resend: false }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          message?: string;
          error?: string;
          resendAvailableAt?: number | null;
        };
        if (cancelled) return;
        if (!res.ok || !data.ok) {
          setSendStatus("error");
          setSendError(data.error || "Unable to send OTP email.");
          if (data.resendAvailableAt) setResendAvailableAt(data.resendAvailableAt);
          return;
        }
        setSendStatus("sent");
        setSendError("");
        setSendMessage(
          data.message || "A 6-digit OTP has been sent to your configured recovery email."
        );
        setResendAvailableAt(data.resendAvailableAt ?? null);
      } catch {
        if (cancelled) return;
        setSendStatus("error");
        setSendError("Network error while sending OTP. Click Resend OTP to try again.");
      }
    }

    void sendInitialOtp();
    return () => {
      cancelled = true;
    };
  }, [initialHasActiveOtp, sessionExpired, initialConfigError]);

  useEffect(() => {
    if (!resendAvailableAt) return;
    const tick = () => setNow(Date.now());
    const initId = setTimeout(tick, 0);
    const intervalId = setInterval(tick, 1000);
    return () => {
      clearTimeout(initId);
      clearInterval(intervalId);
    };
  }, [resendAvailableAt]);

  async function handleResend() {
    setLastAction("send");
    setSendStatus("sending");
    setSendError("");
    setSendMessage("");

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resend: true }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        resendAvailableAt?: number | null;
      };

      if (!res.ok || !data.ok) {
        setSendStatus("error");
        setSendError(data.error || "Unable to resend OTP email.");
        if (data.resendAvailableAt) setResendAvailableAt(data.resendAvailableAt);
        return;
      }

      setSendStatus("sent");
      setSendMessage(data.message || "A new 6-digit OTP has been sent.");
      setResendAvailableAt(data.resendAvailableAt ?? null);
    } catch {
      setSendStatus("error");
      setSendError("Network error while sending OTP. Please try again.");
    }
  }

  const secondsLeft =
    now !== null && resendAvailableAt && resendAvailableAt > now
      ? Math.ceil((resendAvailableAt - now) / 1000)
      : 0;

  const activeError =
    lastAction === "verify" ? verifyState.error || sendError : sendError;

  return (
    <div className="space-y-5">
      {sessionExpired && lastAction !== "send" ? (
        <p
          className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          Your reset session expired. Click Resend OTP to verify a new code.
        </p>
      ) : null}

      {sendStatus === "sending" ? (
        <p
          className="flex items-center gap-2 rounded-md border border-border bg-muted/50 px-3 py-2 text-sm text-muted-foreground"
          role="status"
        >
          <RefreshCw className="h-4 w-4 animate-spin" strokeWidth={1.75} />
          Sending 6-digit OTP to your recovery email…
        </p>
      ) : null}

      {sendStatus === "sent" && sendMessage ? (
        <p
          className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
          role="status"
        >
          <MailCheck className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{sendMessage}</span>
        </p>
      ) : null}

      <form
        action={verifyAction}
        onSubmit={() => setLastAction("verify")}
        className="space-y-5"
      >
        <div>
          <label htmlFor="otp" className="mb-1.5 block text-sm font-medium text-body">
            6-Digit OTP
          </label>
          <div className="relative">
            <KeyRound
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={1.75}
            />
            <input
              id="otp"
              name="otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="\d{6}"
              required
              placeholder="123456"
              className="w-full rounded-lg border border-border bg-background py-2.5 pl-10 pr-3 font-mono text-base tracking-[0.35em] text-heading placeholder:tracking-normal placeholder:text-muted-foreground/60 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        {activeError ? (
          <p
            className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
            role="alert"
          >
            {activeError}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={verifyPending || sendStatus === "sending"}
          className="w-full rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground shadow-sm transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {verifyPending ? "Verifying OTP…" : "Verify OTP"}
        </button>
      </form>

      <div className="flex items-center justify-center">
        <button
          type="button"
          onClick={handleResend}
          disabled={verifyPending || sendStatus === "sending" || secondsLeft > 0}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-opacity hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
        >
          <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
          {secondsLeft > 0
            ? `Resend OTP in ${secondsLeft}s`
            : sendStatus === "error"
              ? "Retry sending OTP"
              : "Resend OTP"}
        </button>
      </div>

      <div className="pt-1 text-center">
        <Link
          href="/admin/login"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-heading"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
