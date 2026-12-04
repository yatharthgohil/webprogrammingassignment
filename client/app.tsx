import { useCallback, useEffect, useRef, useState } from "react";
import { DesignsPage } from "./designs-page";
import type { User } from "../shared/auth.js";
import { AccountMenu } from "./account-menu";
import { auth } from "./auth";
import { AuthPage } from "./auth-page";
import { Landing } from "./landing";
import { currentRoute, pushRoute, replaceRoute, isProtectedRoute, type Route } from "./router";
import { BlogPage, BlogArticle } from "./blog";

import { Studio } from "./studio";

type SessionState =
  | { status: "loading" }
  | { status: "ready"; user: User | null }
  | { status: "error"; message: string };

export function App() {
  const [route, setRoute] = useState<Route>(currentRoute);
  const [session, setSession] = useState<SessionState>({ status: "loading" });
  const sessionRevision = useRef(0);
  const dirtyRef = useRef(false);
  const savingRef = useRef(false);
  const routeRef = useRef(route);
  routeRef.current = route;

  const checkSession = useCallback(async () => {
    const revision = ++sessionRevision.current;
    setSession({ status: "loading" });
    try {
      const user = await auth.session();
      if (revision === sessionRevision.current) setSession({ status: "ready", user });
    } catch (error: unknown) {
      if (revision === sessionRevision.current) {
        setSession({ status: "error", message: error instanceof Error ? error.message : "Could not reach your account. Please try again." });
      }
    }
  }, []);

  useEffect(() => { void checkSession(); }, [checkSession]);

  useEffect(() => {
    if (session.status !== "ready") return;
    if (session.user === null && isProtectedRoute(route)) {
      const next: Route = { kind: "login", next: route };
      replaceRoute(next);
      setRoute(next);
    } else if (session.user !== null && (route.kind === "login" || route.kind === "signup")) {
      replaceRoute(route.next);
      setRoute(route.next);
    }
  }, [route, session]);

  const setClean = useCallback(() => {
    dirtyRef.current = false;
    savingRef.current = false;
  }, []);

  const confirmLeaveStudio = useCallback((): boolean => {
    if (savingRef.current) {
      return window.confirm("Your watch is still saving. Leave the studio? The save may still finish.");
    }
    if (!dirtyRef.current) {
      return true;
    }
    return window.confirm("Discard unsaved changes to this design?");
  }, []);

  const navigate = useCallback(
    (next: Route) => {
      const leavingStudio =
        routeRef.current.kind === "studio" &&
        !(next.kind === "studio" && next.id === routeRef.current.id);
      if (leavingStudio && !confirmLeaveStudio()) {
        return;
      }
      if (leavingStudio) {
        setClean();
      }
      pushRoute(next);
      setRoute(next);
    },
    [confirmLeaveStudio, setClean],
  );

  const handleDirtyChange = useCallback((next: boolean) => {
    dirtyRef.current = next;
  }, []);

  const handleSavingChange = useCallback((next: boolean) => {
    savingRef.current = next;
  }, []);

  const handleRouteChange = useCallback((next: Route) => {
    setRoute(next);
  }, []);

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (dirtyRef.current || savingRef.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const next = currentRoute();
      const previous = routeRef.current;
      const leavingStudio =
        previous.kind === "studio" &&
        !(next.kind === "studio" && next.id === previous.id);
      if (leavingStudio && (dirtyRef.current || savingRef.current) && !confirmLeaveStudio()) {
        window.history.forward();
        return;
      }
      if (leavingStudio) {
        setClean();
      }
      setRoute(next);
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
    };
  }, [confirmLeaveStudio, setClean]);

  const completeAuthentication = useCallback((user: User) => {
    sessionRevision.current++;
    setSession({ status: "ready", user });
  }, []);

  const logout = useCallback(async () => {
    if (routeRef.current.kind === "studio" && !confirmLeaveStudio()) return;
    await auth.logout();
    sessionRevision.current++;
    setClean();
    setSession({ status: "ready", user: null });
    replaceRoute({ kind: "landing" });
    setRoute({ kind: "landing" });
  }, [confirmLeaveStudio, setClean]);

  const user = session.status === "ready" ? session.user : null;
  const account = user === null ? null : <AccountMenu user={user} onLogout={logout} />;

  if (route.kind === "login" || route.kind === "signup") {
    return <AuthPage key={route.kind} route={route} onNavigate={navigate} onAuthenticated={completeAuthentication} />;
  }

  if (isProtectedRoute(route) && user === null) {
    return <main className="studio-status" aria-live="polite">
      <h1>{session.status === "error" ? "Your studio is here." : "Opening your studio…"}</h1>
      <p>{session.status === "error" ? session.message : "Checking your account."}</p>
      {session.status === "error" ? <button className="btn btn--primary" type="button" onClick={() => { void checkSession(); }}>Try again</button> : null}
      <a href="/" onClick={event => { event.preventDefault(); navigate({ kind: "landing" }); }}>Back to home</a>
    </main>;
  }

  if (route.kind === "studio") {
    return (
      <Studio
        route={route}
        onNavigate={navigate}
        onDirtyChange={handleDirtyChange}
        onSavingChange={handleSavingChange}
        onRouteChange={handleRouteChange}
        account={account}
      />
    );
  }

  if (route.kind === "designs" && user !== null) {
    return <DesignsPage onNavigate={navigate} account={account} user={user} />;
  }


  if (route.kind === "blog") return <BlogPage onNavigate={navigate} account={account} signedIn={user !== null} />;
  if (route.kind === "article") return <BlogArticle slug={route.slug} onNavigate={navigate} account={account} signedIn={user !== null} />;

  return <Landing onNavigate={navigate} account={account} signedIn={user !== null} />;
}
