import { createRouter } from "@tanstack/react-router";
import { AppErrorComponent } from "@/lib/error-component";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    defaultErrorComponent: AppErrorComponent,
    scrollRestoration: true,
    defaultPreload: "intent",
    /* Every page move is choreographed by ProjectTransition's own covers.
      A root view-transition fires on hash changes too, and its snapshot
      paints a bottom-to-top lift over the scripted scroll — the wipe it
      makes doubles up and glitches when sections land. */
    defaultViewTransition: false,
  });
}
