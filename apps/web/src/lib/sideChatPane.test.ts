import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import { EnvironmentId, ThreadId } from "@t3tools/contracts";
import { expect, it } from "vite-plus/test";

import { selectActiveRightPanelSurface, useRightPanelStore } from "../rightPanelStore";
import { selectThreadRightPanelState, surfacePlacementOf } from "../rightPanelStore";
import { openSideThread, resolveThreadOpenRoute } from "./sideChatPane";

const environmentId = EnvironmentId.make("environment:test");
const mainRef = scopeThreadRef(environmentId, ThreadId.make("main"));
const sideChatRef = scopeThreadRef(environmentId, ThreadId.make("side-chat"));

it("routes a side chat to its parent with the side chat tab active", () => {
  useRightPanelStore.setState(useRightPanelStore.getInitialState());
  const route = resolveThreadOpenRoute(sideChatRef, {
    lineage: { sideChat: true, parentThreadId: mainRef.threadId } as never,
  });

  expect(route).toEqual(mainRef);
  expect(
    selectActiveRightPanelSurface(useRightPanelStore.getState().byThreadKey, mainRef)?.id,
  ).toBe("thread:side-chat");
  expect(
    resolveThreadOpenRoute(mainRef, {
      lineage: { sideChat: false, parentThreadId: null } as never,
    }),
  ).toBe(mainRef);
});

it("opens a side thread in the requested workspace tab strip", () => {
  useRightPanelStore.setState(useRightPanelStore.getInitialState());
  const navigated: unknown[] = [];
  const open = (
    input: Pick<Parameters<typeof openSideThread>[0], "threadRef" | "panelRef" | "intent">,
  ) => openSideThread({ ...input, navigate: (ref) => void navigated.push(ref) });
  const surfaces = () =>
    selectThreadRightPanelState(useRightPanelStore.getState().byThreadKey, mainRef).surfaces;

  expect(open({ threadRef: sideChatRef, panelRef: mainRef, intent: "primary" })).toBe("panel");
  expect(surfaces().map((surface) => surface.id)).toEqual(["thread:side-chat"]);
  expect(navigated).toEqual([]);

  expect(open({ threadRef: sideChatRef, panelRef: mainRef, intent: "alternate" })).toBe("main");
  const workspace = () =>
    selectThreadRightPanelState(useRightPanelStore.getState().byThreadKey, mainRef);
  expect(workspace().mainActiveSurfaceId).toBe("thread:side-chat");
  expect(workspace().isOpen).toBe(false);
  expect(open({ threadRef: sideChatRef, panelRef: mainRef, intent: "main" })).toBe("main");
  expect(surfaces()).toHaveLength(1);
  expect(navigated).toEqual([]);

  // No panel shows a thread beside itself, of another environment, or where there is none.
  const elsewhere = scopeThreadRef(EnvironmentId.make("environment:other"), sideChatRef.threadId);
  expect(open({ threadRef: mainRef, panelRef: mainRef, intent: "panel" })).toBe("main");
  expect(open({ threadRef: elsewhere, panelRef: mainRef, intent: "panel" })).toBe("main");
  expect(open({ threadRef: sideChatRef, panelRef: null, intent: "panel" })).toBe("main");
  expect(navigated).toEqual([mainRef, elsewhere, sideChatRef]);
  expect(surfaces()).toHaveLength(1);
});

it("selects an existing side thread tab in its pane unless a pane is chosen", () => {
  useRightPanelStore.setState(useRightPanelStore.getInitialState());
  const navigate = () => undefined;
  const store = useRightPanelStore.getState();
  const workspace = () =>
    selectThreadRightPanelState(useRightPanelStore.getState().byThreadKey, mainRef);
  store.openThread(mainRef, sideChatRef.threadId);
  store.moveSurfaceToPane(mainRef, "thread:side-chat", "bottom");

  openSideThread({ threadRef: sideChatRef, panelRef: mainRef, intent: "primary", navigate });
  expect(surfacePlacementOf(workspace(), "thread:side-chat")).toBe("bottom");
  expect(workspace().bottomActiveSurfaceId).toBe("thread:side-chat");

  openSideThread({ threadRef: sideChatRef, panelRef: mainRef, intent: "main", navigate });
  expect(surfacePlacementOf(workspace(), "thread:side-chat")).toBe("main");
  expect(workspace().mainActiveSurfaceId).toBe("thread:side-chat");
});
