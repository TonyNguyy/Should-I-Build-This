import { useEffect, useState } from "react";

export type Route =
  | { name: "home" }
  | { name: "rate" }
  | { name: "methodology" }
  | { name: "sample" }
  | { name: "report"; id: string }
  | { name: "shared"; data: string };

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#\/?/, "");
  const [first, ...rest] = path.split("/");
  const arg = rest.join("/");
  switch (first) {
    case "rate": return { name: "rate" };
    case "methodology": return { name: "methodology" };
    case "sample": return { name: "sample" };
    case "report": return arg ? { name: "report", id: arg } : { name: "home" };
    case "r": return arg ? { name: "shared", data: arg } : { name: "home" };
    default: return { name: "home" };
  }
}

export function href(route: Route): string {
  switch (route.name) {
    case "home": return "#/";
    case "report": return `#/report/${route.id}`;
    case "shared": return `#/r/${route.data}`;
    default: return `#/${route.name}`;
  }
}

export function navigate(route: Route): void {
  window.location.hash = href(route);
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}
