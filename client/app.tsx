import { useCallback, useEffect, useRef, useState } from "react";
import { DesignsPage } from "./designs-page";
import { Landing } from "./landing";
import { currentRoute, pushRoute, type Route } from "./router";
import { Studio } from "./studio";

export function App() {
  const [route, setRoute] = useState<Route>(currentRoute);
  const dirtyRef = useRef(false);
  const savingRef = useRef(false);
  const routeRef = useRef(route);
  routeRef.current = route;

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

  if (route.kind === "studio") {
    return (
      <Studio
        route={route}
        onNavigate={navigate}
        onDirtyChange={handleDirtyChange}
        onSavingChange={handleSavingChange}
        onRouteChange={handleRouteChange}
      />
    );
  }

  if (route.kind === "designs") {
    return <DesignsPage onNavigate={navigate} />;
  }

  return <Landing onNavigate={navigate} />;
}
