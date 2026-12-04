export type ProtectedRoute =
  | { kind: "studio"; id: string | null }
  | { kind: "designs" };

export type Route =
  | { kind: "landing" }
  | { kind: "blog" }
  | { kind: "article"; slug: string }
  | ProtectedRoute
  | { kind: "login" | "signup"; next: ProtectedRoute };

export function parsePath(pathname: string): Route {
  const url = new URL(pathname, window.location.origin);
  pathname = url.pathname;
  if (pathname === "/login" || pathname === "/signup") {
    const destination = url.searchParams.get("next");
    const next = destination?.startsWith("/studio/") || destination === "/studio" || destination === "/designs"

      ? parsePath(destination)
      : null;
    return {
      kind: pathname === "/login" ? "login" : "signup",
      next: next !== null && isProtectedRoute(next) ? next : { kind: "designs" },
    };
  }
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
  if (pathname === "/blog") return { kind: "blog" };
  if (pathname.startsWith("/blog/")) {
    return { kind: "article", slug: pathname.slice("/blog/".length) };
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
    case "blog":
      return "/blog";
    case "article":
      return `/blog/${encodeURIComponent(route.slug)}`;

    case "login":
    case "signup":
      return `/${route.kind}?next=${encodeURIComponent(pathFor(route.next))}`;
    default: {
      const _exhaustive: never = route;
      return _exhaustive;
    }
  }
}

export function isProtectedRoute(route: Route): route is ProtectedRoute {
  return route.kind === "studio" || route.kind === "designs";
}

export function currentRoute(): Route {
  return parsePath(window.location.pathname + window.location.search);
}

export function pushRoute(route: Route): void {
  window.history.pushState(null, "", pathFor(route));
}

export function replaceRoute(route: Route): void {
  window.history.replaceState(null, "", pathFor(route));
}
