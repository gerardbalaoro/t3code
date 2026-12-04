import type { ScopedThreadRef } from "@t3tools/contracts";
import { useNavigate } from "@tanstack/react-router";

import { type LinkedThreadSurface, linkedThreadRouteParams } from "../linkedThreadSurface";
import { type ThreadSurface, useRightPanelStore } from "../rightPanelStore";

/** Moves a local side thread to the main tab strip, or opens a linked thread in its route. */
export function useOpenSurfaceInMainView(panelRef: ScopedThreadRef | null) {
  const navigate = useNavigate();
  return (surface: ThreadSurface | LinkedThreadSurface) => {
    if (panelRef === null) return;
    const store = useRightPanelStore.getState();
    if (surface.kind === "thread") {
      store.moveSurfaceToPane(panelRef, surface.id, "main");
      return;
    }
    store.closeSurface(panelRef, surface.id);
    void navigate({
      to: "/linked/$viaEnvironmentId/$linkedEnvironmentId/$linkedThreadId",
      params: linkedThreadRouteParams(surface),
    });
  };
}
