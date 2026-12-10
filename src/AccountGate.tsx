import { useEffect, useState, type FormEvent } from "react";
import {
  backend,
  enroll,
  getAccount,
  type FamilyAccount,
} from "./familyBackend";
import type { FamilyRole } from "./learningState";

export interface AccountSession {
  userId: string;
  account: FamilyAccount;
  view: FamilyRole;
}

const viewKey = (userId: string) => `vanisign-dashboard:${userId}`;

export function rememberDashboard(userId: string, view: FamilyRole) {
  try {
    sessionStorage.setItem(viewKey(userId), view);
  } catch {
    // The selected dashboard remains available for this visit.
  }
}

function restoredDashboard(userId: string, account: FamilyAccount): FamilyRole {
  try {
    if (
      account.role === "parent" &&
      account.profile.learner &&
      sessionStorage.getItem(viewKey(userId)) === "child"
    )
      return "child";
  } catch {
    // Use the account's dashboard when session storage is unavailable.
  }
  return account.role;
}

const errorMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";

interface AccountGateProps {
  onReady(session: AccountSession, openDashboard?: boolean): void;
  onDemo(): void;
}

export function AccountGate({ onReady, onDemo }: AccountGateProps) {
  const [role, setRole] = useState<FamilyRole>("parent");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [unlinkedUser, setUnlinkedUser] = useState<string>();
  const [verification, setVerification] = useState<{
    email: string;
    code: string;
  }>();
  const [busy, setBusy] = useState(!!backend);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!backend) return;
    let cancelled = false;
    async function restore() {
      try {
        const { data } = await backend!.auth.getCurrentUser();
        if (!data?.user || cancelled) return;
        const account = await getAccount();
        if (cancelled) return;
        if (account)
          onReady({
            userId: data.user.id,
            account,
            view: restoredDashboard(data.user.id, account),
          });
        else setUnlinkedUser(data.user.id);
      } catch (reason) {
        if (!cancelled) setError(errorMessage(reason));
      } finally {
        if (!cancelled) setBusy(false);
      }
    }
    void restore();
    return () => {
      cancelled = true;
    };
  }, [onReady]);

  async function finish(userId: string, code: string, createFamily: boolean) {
    const account = await getAccount();
    if (account) {
      if (account.role === "child" && role === "parent") {
        await backend!.auth.signOut();
        throw new Error("This is a child account. Choose Child to sign in.");
      }
      if (
        account.role === "parent" &&
        role === "child" &&
        !account.profile.learner
      ) {
        await backend!.auth.signOut();
        throw new Error(
          "Sign in as Parent and save the family profile before opening the child dashboard.",
        );
      }
      onReady({ userId, account, view: role }, true);
    } else if (createFamily) {
      setUnlinkedUser(userId);
      const linked = await enroll(role, code);
      onReady({ userId, account: linked, view: linked.role }, true);
    } else {
      setUnlinkedUser(userId);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!backend || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const code = String(form.get("family-code") ?? "").trim();
    try {
      if (
        !verification &&
        role === "child" &&
        (mode === "signup" || unlinkedUser) &&
        !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(code)
      ) {
        throw new Error(
          "Enter the complete family code from your parent’s dashboard.",
        );
      }
      if (unlinkedUser) {
        const account = await enroll(role, code);
        onReady({ userId: unlinkedUser, account, view: account.role }, true);
      } else if (verification) {
        const { data, error } = await backend.auth.verifyEmail({
          email: verification.email,
          otp: String(form.get("otp") ?? ""),
        });
        if (error) throw new Error(error.message);
        setVerification(undefined);
        if (data?.user)
          await finish(
            data.user.id,
            verification.code,
            role === "parent" || !!verification.code,
          );
        else {
          setMode("login");
          setMessage(
            "Email verified. Sign in to finish setting up your account.",
          );
        }
      } else if (mode === "signup") {
        const { data, error } = await backend.auth.signUp({
          email,
          password,
          redirectTo: new URL("learning.html", location.href).href,
        });
        if (error) throw new Error(error.message);
        if (data?.requireEmailVerification) {
          const config = await backend.auth.getPublicAuthConfig();
          if (config.data?.verifyEmailMethod === "code")
            setVerification({ email, code });
          else {
            setMode("login");
            setMessage(
              "Open the verification link in your email, then return to sign in.",
            );
          }
        } else if (data?.user) {
          await finish(data.user.id, code, true);
        }
      } else {
        const { data, error } = await backend.auth.signInWithPassword({
          email,
          password,
        });
        if (error?.statusCode === 403) {
          const config = await backend.auth.getPublicAuthConfig();
          if (config.data?.verifyEmailMethod === "code") {
            setVerification({ email, code: "" });
            setMessage(
              "Verify your email to continue. You can request a new code below.",
            );
            return;
          }
        }
        if (error) throw new Error(error.message);
        if (data?.user) await finish(data.user.id, code, false);
      }
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="site-header wrap">
        <a href="index.html" className="brand">
          <span className="brand-mark" aria-hidden="true">
            ♡
          </span>
          Vani<span>Sign</span>
        </a>
        <a className="home-link" href="index.html">
          ← Back to welcome
        </a>
      </header>
      <main className="wrap account-layout">
        <section
          className="workspace account-panel"
          aria-labelledby="account-title"
        >
          <p className="section-label">VaniSign accounts</p>
          <h1 id="account-title">
            {unlinkedUser
              ? "Connect your account"
              : verification
                ? "Verify your email"
                : mode === "signup"
                  ? "Create your account"
                  : "Welcome back"}
          </h1>
          <p>
            {verification
              ? `Enter the verification code sent to ${verification.email}.`
              : "Choose how you’ll use VaniSign. Your family profile and progress follow you across devices."}
          </p>
          {!backend && (
            <p role="status">
              Cloud accounts are unavailable on this deployment. You can still
              try the device-only demo.
            </p>
          )}
          <form className="account-form" onSubmit={submit}>
            {!verification && (
              <fieldset className="account-roles" disabled={busy}>
                <legend>Choose your role</legend>
                {(["parent", "child"] as const).map((option) => (
                  <label className="role-option" key={option}>
                    <input
                      type="radio"
                      name="role"
                      checked={role === option}
                      onChange={() => {
                        setRole(option);
                        setError("");
                      }}
                    />
                    <span>
                      <strong>
                        {option === "parent" ? "Parent" : "Child"}
                      </strong>
                      <small>
                        {option === "parent"
                          ? "Family profile, signs and progress"
                          : "Lessons, picture quizzes and games"}
                      </small>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
            {verification ? (
              <label>
                Verification code
                <input
                  name="otp"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  required
                />
              </label>
            ) : !unlinkedUser ? (
              <>
                <label>
                  Email address
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                  />
                </label>
                <label>
                  Password
                  <input
                    name="password"
                    type="password"
                    autoComplete={
                      mode === "signup" ? "new-password" : "current-password"
                    }
                    minLength={mode === "signup" ? 8 : undefined}
                    required
                  />
                </label>
              </>
            ) : null}
            {!verification &&
              !unlinkedUser &&
              role === "child" &&
              mode === "login" && (
                <p className="account-help">
                  Using the same email as your parent? Enter the family
                  account’s email and password to open the child dashboard.
                </p>
              )}
            {!verification &&
              role === "child" &&
              (mode === "signup" || unlinkedUser) && (
                <label>
                  Family code
                  <input
                    name="family-code"
                    autoComplete="off"
                    aria-describedby="family-code-help"
                    required
                  />
                  <small id="family-code-help">
                    Ask your parent to open{" "}
                    <strong>
                      Parent dashboard → Link a child account → Create family
                      code
                    </strong>
                    . Paste that code here to link your separate account to the
                    family.
                  </small>
                </label>
              )}
            {!verification &&
              !unlinkedUser &&
              role === "child" &&
              mode === "signup" && (
                <button
                  className="button outline"
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setMode("login");
                    setError("");
                    setMessage("");
                  }}
                >
                  Use the parent’s email instead
                </button>
              )}
            <button
              className="button primary"
              disabled={busy || !backend}
              type="submit"
            >
              {busy
                ? "Please wait…"
                : unlinkedUser
                  ? "Continue to dashboard"
                  : verification
                    ? "Verify email"
                    : mode === "signup"
                      ? "Create account"
                      : "Sign in"}
            </button>
          </form>
          {message && <p role="status">{message}</p>}
          {error && (
            <p className="account-error" role="alert">
              {error}
            </p>
          )}
          {verification && (
            <button
              className="button outline"
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  const response = await backend!.auth.resendVerificationEmail({
                    email: verification.email,
                  });
                  if (response.error) throw new Error(response.error.message);
                  setMessage("A new verification code was requested.");
                } catch (reason) {
                  setError(errorMessage(reason));
                } finally {
                  setBusy(false);
                }
              }}
            >
              Resend code
            </button>
          )}
          {!unlinkedUser && !verification && (
            <button
              className="button outline"
              type="button"
              disabled={busy}
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setError("");
                setMessage("");
              }}
            >
              {mode === "login" ? "Create an account" : "Back to sign in"}
            </button>
          )}
          {unlinkedUser && (
            <button
              className="button outline"
              disabled={busy}
              type="button"
              onClick={async () => {
                setBusy(true);
                const result = await backend!.auth.signOut();
                setBusy(false);
                if (result.error) setError(result.error.message);
                else setUnlinkedUser(undefined);
              }}
            >
              Use a different account
            </button>
          )}
          <button
            className="button account-demo"
            type="button"
            disabled={busy}
            onClick={onDemo}
          >
            Try the demo on this device
          </button>
        </section>
      </main>
    </>
  );
}
