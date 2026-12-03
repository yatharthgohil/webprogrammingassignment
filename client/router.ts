export type Route =
  | { kind: "landing" }
  | { kind: "studio"; id: string | null }
  | { kind: "designs" };

export function parsePath(pathname: string): Route {
  if (pathname === "/studio") {
    return { kind: "studio", id: null };
  }
  if (pathname.startsWith("/studio/")) {
    const id = pathname.slice("/studio/".length);
    return id.length > 0 ? { kind: "studio", id } : { kind: "landing" };
  }
  if (pathname === "/designs") {
    return { kind: "designs" };
  }
  return { kind: "landing" };
}

export function pathFor(route: Route): string {
  switch (route.kind) {
    case "landing":
      return "/";
    case "studio":
      return route.id === null ? "/studio" : `/studio/${route.id}`;
    case "designs":
      return "/designs";
    default: {
      const _exhaustive: never = route;
      return _exhaustive;
    }
  }
}

export function currentRoute(): Route {
  return parsePath(window.location.pathname);
}

export function pushRoute(route: Route): void {
  window.history.pushState(null, "", pathFor(route));
}

export function replaceRoute(route: Route): void {
  window.history.replaceState(null, "", pathFor(route));
}
