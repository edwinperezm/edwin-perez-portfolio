import { useRouterState } from "@tanstack/react-router";

// The public site and the two review builds share components, not URL prefixes.
export function usePortfolioPaths() {
  const base = useRouterState({
    select: ({ location }) => {
      const segment = location.pathname.split("/")[1];
      return segment === "v2" ? "/v2" : segment === "v3" ? "/v3" : "";
    },
  });
  return {
    home: base || "/",
    work: `${base}/work`,
    project: `${base}/work/$slug`,
    resume: `${base}/resume`,
  } as const;
}
