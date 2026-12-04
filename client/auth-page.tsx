import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { loginSchema, signupSchema, type User } from "../shared/auth.js";
import { ApiError } from "../shared/design.js";
import { auth } from "./auth";
import { pathFor, type Route } from "./router";

type FormState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "error"; message: string; issues: { path: string; message: string }[] };

export function AuthPage({ route, onNavigate, onAuthenticated }: {
  route: Extract<Route, { kind: "login" | "signup" }>;
  onNavigate: (route: Route) => void;
  onAuthenticated: (user: User) => void;
}) {
  const signup = route.kind === "signup";
  const [state, setState] = useState<FormState>({ status: "idle" });
  const [visible, setVisible] = useState(false);
  const active = useRef(true);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  const issue = (field: string) => state.status === "error"
    ? state.issues.find(item => item.path === field)?.message
    : undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.status === "pending") return;
    const fields = new FormData(event.currentTarget);
    const credentials = { username: fields.get("username"), password: fields.get("password") };
    const parsed = signup
      ? signupSchema.safeParse({ ...credentials, name: fields.get("name") })
      : loginSchema.safeParse(credentials);
    if (!parsed.success) {
      const issues = parsed.error.issues.map(item => {
        const path = item.path.join(".");
        const message = path === "name" ? "Enter your name."
          : path === "username" ? "Use 3 to 32 letters, numbers or underscores."
          : path === "password" ? (signup ? "Use 8 to 128 characters for your password." : "Enter your password.")
          : item.message;
        return { path, message };
      });
      setState({ status: "error", message: "Check the details below and try again.", issues });
      const first = formRef.current?.elements.namedItem(issues[0]?.path ?? "");
      if (first instanceof HTMLElement) first.focus();
      return;
    }
    setState({ status: "pending" });
    try {
      const user = await auth.enter(route.kind, parsed.data);
      if (active.current) onAuthenticated(user);
    } catch (error: unknown) {
      if (!active.current) return;
      setState({
        status: "error",
        message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
        issues: error instanceof ApiError ? error.issues ?? [] : [],
      });
    }
  }

  const alternative: Route = { kind: signup ? "login" : "signup", next: route.next };
  return (
    <main className="account-page">
      <header className="landing__nav account-page__nav">
        <a className="landing__brand" href="/" onClick={event => {
          event.preventDefault(); onNavigate({ kind: "landing" });
        }}>Yatharth&apos;s Watch Studio</a>
        <a href="/" onClick={event => { event.preventDefault(); onNavigate({ kind: "landing" }); }}>Back to home</a>
      </header>
      <section className="account-form" aria-labelledby="account-title">
        <h1 id="account-title">{signup ? "Make time yours." : "Welcome back."}</h1>
        <p className="account-form__intro">{signup
          ? "Create an account. Give your watch ideas a place to live."
          : "Log in to your studio. Your next watch is waiting."}</p>
        <form ref={formRef} onSubmit={event => { void submit(event); }} noValidate aria-busy={state.status === "pending"}>
          {signup ? <div className="account-field">
            <label htmlFor="account-name">Name</label>
            <input id="account-name" name="name" autoComplete="name" maxLength={80} required
              aria-invalid={!!issue("name")} aria-describedby={issue("name") ? "name-error" : undefined} />
            {issue("name") ? <p className="field-error" id="name-error">{issue("name")}</p> : null}
          </div> : null}
          <div className="account-field">
            <label htmlFor="account-username">Username</label>
            <input id="account-username" name="username" autoComplete="username" maxLength={32} required
              spellCheck={false} autoCapitalize="none" aria-invalid={!!issue("username")}
              aria-describedby={issue("username") ? "username-error" : undefined} />
            {issue("username") ? <p className="field-error" id="username-error">{issue("username")}</p> : null}
          </div>
          <div className="account-field">
            <label htmlFor="account-password">Password</label>
            <div className="password-field">
              <input id="account-password" name="password" type={visible ? "text" : "password"}
                autoComplete={signup ? "new-password" : "current-password"} maxLength={128} required
                aria-invalid={!!issue("password")} aria-describedby={issue("password") ? "password-error" : signup ? "password-hint" : undefined} />
              <button type="button" onClick={() => setVisible(value => !value)}
                aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible}>
                {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
            {issue("password") ? <p className="field-error" id="password-error">{issue("password")}</p>
              : signup ? <p className="account-field__hint" id="password-hint">At least 8 characters.</p> : null}
          </div>
          {state.status === "error" ? <p className="account-error" role="alert">{state.message}</p> : null}
          <button className="btn btn--primary account-form__submit" type="submit" disabled={state.status === "pending"}>
            {state.status === "pending" ? (signup ? "Creating your account…" : "Logging in…") : signup ? "Create account" : "Log in"}
            {state.status !== "pending" ? <ArrowRight size={18} aria-hidden="true" /> : null}
          </button>
        </form>
        <p className="account-form__switch">{signup ? "Already have an account?" : "New to the studio?"} <a
          href={pathFor(alternative)} onClick={event => { event.preventDefault(); onNavigate(alternative); }}>
          {signup ? "Log in" : "Create an account"}</a></p>
      </section>
      <footer className="account-page__footer">Your ideas. Saved in your studio.</footer>
    </main>
  );
}
