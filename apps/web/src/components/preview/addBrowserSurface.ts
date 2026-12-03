import {
  mapAtomCommandResult,
  type AtomCommandResult,
} from "@t3tools/client-runtime/state/runtime";
import type { PreviewSessionSnapshot, ScopedThreadRef } from "@t3tools/contracts";

import type { BrowserSettingsReadError, OpenPreviewMutation } from "~/browser/openFileInPreview";
import {
  rightPanelHostRef,
  selectThreadRightPanelState,
  surfacePlacementOf,
  surfacesInPlacement,
  useRightPanelStore,
  withSurfacePlacement,
  type SurfacePlacement,
} from "~/rightPanelStore";

import { openPreviewSession } from "./openPreviewSession";

export async function addBrowserSurface<E>(input: {
  readonly threadRef: ScopedThreadRef;
  readonly openPreview: OpenPreviewMutation<E>;
  readonly profileId?: string | undefined;
  readonly duplicateFrom?: PreviewSessionSnapshot;
  readonly placement?: SurfacePlacement;
}): Promise<AtomCommandResult<void, E | BrowserSettingsReadError>> {
  const source = input.duplicateFrom;
  const threadRef = rightPanelHostRef(input.threadRef);
  const result = await openPreviewSession({
    openPreview: input.openPreview,
    threadRef,
    ...(input.profileId === undefined ? {} : { profileId: input.profileId }),
    ...(source === undefined
      ? {}
      : {
          ...(source.navStatus._tag === "Idle" ? {} : { url: source.navStatus.url }),
          ...(source.profileId === undefined ? {} : { profileId: source.profileId }),
          ...(source.viewport === undefined ? {} : { viewport: source.viewport }),
          ...(source.zoomFactor === undefined ? {} : { zoomFactor: source.zoomFactor }),
          ...(source.colorScheme === undefined ? {} : { colorScheme: source.colorScheme }),
          runtime: source.runtime ?? "desktop",
        }),
  });
  return mapAtomCommandResult(result, (snapshot) => {
    const panels = useRightPanelStore.getState();
    const thread = selectThreadRightPanelState(panels.byThreadKey, threadRef);
    const sourceTab =
      source &&
      thread.surfaces.find(
        (surface) => surface.kind === "preview" && surface.resourceId === source.tabId,
      );
    const placement =
      input.placement ?? (sourceTab ? surfacePlacementOf(thread, sourceTab.id) : undefined);
    const open = () => panels.openBrowser(threadRef, snapshot.tabId);
    if (placement === undefined) open();
    else withSurfacePlacement(placement, open);
    if (sourceTab) {
      const current = selectThreadRightPanelState(
        useRightPanelStore.getState().byThreadKey,
        threadRef,
      );
      const surfaces = surfacesInPlacement(
        current,
        surfacePlacementOf(current, `browser:${snapshot.tabId}`),
      );
      const sourceIndex = surfaces.findIndex((surface) => surface.id === sourceTab.id);
      const duplicate = surfaces.find(
        (surface) => surface.kind === "preview" && surface.resourceId === snapshot.tabId,
      );
      if (sourceIndex >= 0 && duplicate) {
        panels.moveSurface(threadRef, duplicate.id, sourceIndex + 1);
      }
    }
  });
}
