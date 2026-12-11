import { useEffect, useState, type FormEvent } from "react";
import {
  backend,
  enroll,
  getAccount,
  type FamilyAccount,
} from "./familyBackend";
import type { FamilyRole } from "./learningState";
import { StorybookBrand, StorybookWorld } from "./StorybookWorld";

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
  chooseDashboard: boolean;
  onReady(session: AccountSession, openDashboard?: boolean): void;
  onDemo(): void;
}

export function AccountGate({
  chooseDashboard,
  onReady,
  onDemo,
}: AccountGateProps) {
  const [role, setRole] = useState<FamilyRole>("parent");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [unlinkedUser, setUnlinkedUser] = useState<string>();
  const [returning, setReturning] = useState<AccountSession>();
  const [verification, setVerification] = useState<{
    email: string;
    view: FamilyRole;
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
        if (account) {
          const session = {
            userId: data.user.id,
            account,
            view: restoredDashboard(data.user.id, account),
          };
          if (chooseDashboard) {
            setRole(session.view);
            setReturning(session);
          } else onReady(session);
        } else setUnlinkedUser(data.user.id);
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
  }, [chooseDashboard, onReady]);

  async function finish(
    userId: string,
    view: FamilyRole,
    createFamily: boolean,
  ) {
    const account = await getAccount();
    if (account) {
      if (account.role === "child" && view === "parent") {
        await backend!.auth.signOut();
        throw new Error("This is a child account. Choose Child to sign in.");
      }
      if (
        account.role === "parent" &&
        view === "child" &&
        !account.profile.learner
      ) {
        await backend!.auth.signOut();
        throw new Error(
          "Sign in as Parent and save the family profile before opening the child dashboard.",
        );
      }
      onReady({ userId, account, view }, true);
    } else if (createFamily) {
      setUnlinkedUser(userId);
      const linked = await enroll();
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
    try {
      if (returning) {
        if (role === "child" && !returning.account.profile.learner) {
          throw new Error(
            "Continue as Parent to save the family profile first.",
          );
        }
        onReady({ ...returning, view: role }, true);
      } else if (unlinkedUser) {
        const account = await enroll();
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
            verification.view,
            verification.view === "parent",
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
            setVerification({ email, view: "parent" });
          else {
            setMode("login");
            setMessage(
              "Open the verification link in your email, then return to sign in.",
            );
          }
        } else if (data?.user) {
          await finish(data.user.id, "parent", true);
        }
      } else {
        const { data, error } = await backend.auth.signInWithPassword({
          email,
          password,
        });
        if (error?.statusCode === 403) {
          const config = await backend.auth.getPublicAuthConfig();
          if (config.data?.verifyEmailMethod === "code") {
            setVerification({ email, view: role });
            setMessage(
              "Verify your email to continue. You can request a new code below.",
            );
            return;
          }
        }
        if (error) throw new Error(error.message);
        if (data?.user) await finish(data.user.id, role, false);
      }
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="storybook-account">
      <header className="site-header wrap story-header">
        <StorybookBrand href="index.html" />
        <a className="story-nav-signin" href="index.html">
          ← Back to welcome
        </a>
      </header>
      <main className="wrap account-layout">
        <div className="account-story-art">
          <StorybookWorld priority />
          <p>Learning beyond sound.</p>
        </div>
        <section
          className="workspace account-panel"
          aria-labelledby="account-title"
        >
          <h1 id="account-title">
            {unlinkedUser
              ? "Finish family setup"
              : verification
                ? "Verify your email"
                : mode === "signup"
                  ? "Create a family account"
                  : "Welcome back"}
          </h1>
          <p>
            {verification
              ? `Enter the verification code sent to ${verification.email}.`
              : unlinkedUser || mode === "signup"
                ? "Set up one account for your family. You can choose the Parent or Child dashboard when you sign in."
                : returning
                  ? "You’re signed in. Choose the dashboard you want to open."
                  : "Use your family email and password, then choose the dashboard you want to open."}
          </p>
          {!backend && (
            <p role="status">
              Cloud accounts are unavailable on this deployment. You can still
              try the device-only demo.
            </p>
          )}
          <form className="account-form" onSubmit={submit}>
            {!verification && !unlinkedUser && mode === "login" && (
              <fieldset className="account-roles" disabled={busy}>
                <legend>Choose your role</legend>
                {(returning?.account.role === "child"
                  ? (["child"] as const)
                  : (["parent", "child"] as const)
                ).map((option) => (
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
            ) : !unlinkedUser && !returning ? (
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
              !returning &&
              role === "child" &&
              mode === "login" && (
                <p className="account-help">
                  Using the same email as your parent? Enter the family
                  account’s email and password to open the child dashboard.
                </p>
              )}
            <button
              className="button primary"
              disabled={busy || !backend}
              type="submit"
            >
              {busy
                ? "Please wait…"
                : unlinkedUser
                  ? "Continue to family setup"
                  : verification
                    ? "Verify email"
                    : mode === "signup"
                      ? "Create account"
                      : returning
                        ? `Continue as ${role === "parent" ? "Parent" : "Child"}`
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
          {!unlinkedUser && !verification && !returning && (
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
              {mode === "login" ? "Create a family account" : "Back to sign in"}
            </button>
          )}
          {(unlinkedUser || returning) && (
            <button
              className="button outline"
              disabled={busy}
              type="button"
              onClick={async () => {
                setBusy(true);
                const result = await backend!.auth.signOut();
                setBusy(false);
                if (result.error) setError(result.error.message);
                else {
                  setUnlinkedUser(undefined);
                  setReturning(undefined);
                }
              }}
            >
              Use a different account
            </button>
          )}
          {!backend && (
            <button
              className="button account-demo"
              type="button"
              disabled={busy}
              onClick={onDemo}
            >
              Try the demo on this device
            </button>
          )}
        </section>
      </main>
    </div>
  );
}
