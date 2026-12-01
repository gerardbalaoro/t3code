import type { EnvironmentId, ScopedThreadRef } from "@t3tools/contracts";
import { sideThreadKindOf } from "@t3tools/client-runtime/side-thread";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useGT, useMessages } from "gt-react";
import { MessagesSquareIcon } from "lucide-react";
import {
  formatHostedThreadLink,
  guessThreadLinkRef,
  threadLinkCandidates,
  type ThreadLink,
} from "@t3tools/shared/threadLinks";
import { unknownThreadLinkLabel } from "@t3tools/shared/threadLinksCopy";
import { resolveLinkedThreadOpen } from "@t3tools/client-runtime/linked-thread";

import { configuredHostedAppUrl } from "../../hostedPairing";
import { useThreadRefs, useThreadShell } from "../../state/entities";
import { useConnectedEnvironmentIds, useEnvironmentIdentities } from "../../state/environments";
import { useSideThreadTrigger } from "../../hooks/useSideThreadTrigger";
import { openLinkedThreadRead, openSideThread } from "../../lib/sideChatPane";
import { useLinkedEnvironments } from "../../state/peerLinks";
import { orchestrationEnvironment } from "../../state/orchestration";
import { useEnvironmentQuery } from "../../state/query";
import { useAtomQueryRunner } from "../../state/use-atom-query-runner";
import { buildThreadRouteParams } from "../../threadRoutes";
import { ContextChip, ContextChipLabel } from "../ContextChip";
import { UnresolvedChip } from "../contextChipParts";
import { ThreadContextChip } from "../ThreadContextChip";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";

/** `label` is the link's written text; an autolink has none. */
export function MarkdownThreadLink(props: {
  readonly environmentId: EnvironmentId;
  /** The thread the link is written in; a linked environment's thread can open in its right panel. */
  readonly threadRef?: ScopedThreadRef | undefined;
  readonly link: ThreadLink;
  readonly label: string | null;
}) {
  const gt = useGT();
  const messages = useMessages();
  const navigate = useNavigate();
  const router = useRouter();
  const loadFamily = useAtomQueryRunner(orchestrationEnvironment.threadFamily, {
    reportFailure: false,
  });
  const trigger = useSideThreadTrigger();
  const panelRef = props.threadRef ?? null;
  const candidates = threadLinkCandidates(props.link, props.environmentId);
  const writtenRef = candidates[0]!;
  const written = useThreadShell(writtenRef);
  const saved = useEnvironmentIdentities().some(
    (environment) => environment.environmentId === writtenRef.environmentId,
  );
  const connected = useConnectedEnvironmentIds().includes(writtenRef.environmentId);
  // A thread on a machine this client is not connected to still reads through the one that links to it.
  const linkedLabel = useLinkedEnvironments(
    connected || writtenRef.environmentId === props.environmentId ? null : props.environmentId,
    writtenRef.environmentId,
  ).get(writtenRef.environmentId);
  // A shell cached from an earlier connection does not make the thread open there now.
  const linked =
    resolveLinkedThreadOpen({
      environmentId: writtenRef.environmentId,
      viaEnvironmentId: props.environmentId,
      own: saved ? { connected } : undefined,
      linked: linkedLabel !== undefined,
    }) === "linked";
  const reachable = saved && !linked;
  const lookup = useEnvironmentQuery(
    written === null && reachable
      ? orchestrationEnvironment.threadLinkMetadata({
          environmentId: writtenRef.environmentId,
          input: { threadIds: candidates.map((ref) => ref.threadId) },
        })
      : null,
  );
  const settled = lookup.isSuccess && !lookup.isPending;
  const target =
    written !== null
      ? { ref: writtenRef, metadata: written }
      : (candidates.flatMap((ref) => {
          const metadata = lookup.data?.[ref.threadId];
          return metadata ? [{ ref, metadata }] : [];
        })[0] ?? null);
  const missing = target === null && (settled || !reachable);
  const guess = missing && props.link.environmentId === null;
  const refs = useThreadRefs(guess);
  const remoteRef = guess
    ? guessThreadLinkRef(
        props.link,
        refs.filter((ref) => ref.environmentId !== writtenRef.environmentId),
      )
    : null;
  const remote = useThreadShell(remoteRef);
  const resolved = target ?? (remoteRef && remote ? { ref: remoteRef, metadata: remote } : null);
  if (linked && linkedLabel !== undefined) {
    const knownTitle = props.label ?? written?.title ?? null;
    const title = knownTitle ?? gt("Thread on {label}", { label: linkedLabel });
    return (
      <SharedTooltipTrigger
        render={
          <ContextChip
            kind="thread"
            render={
              <button
                type="button"
                {...trigger(
                  (intent) =>
                    openLinkedThreadRead({
                      panelRef,
                      target: {
                        viaEnvironmentId: props.environmentId,
                        ...writtenRef,
                        label: linkedLabel,
                        title: knownTitle,
                      },
                      intent,
                      navigate,
                    }),
                  // Outside a thread there is no panel to read it in.
                  { panel: panelRef !== null },
                )}
              />
            }
            aria-label={gt("Thread, {title}", { title })}
            data-markdown-copy={formatHostedThreadLink(writtenRef, title, configuredHostedAppUrl())}
          >
            <MessagesSquareIcon />
            <ContextChipLabel>{title}</ContextChipLabel>
          </ContextChip>
        }
        label={gt("Read the thread on {label}", { label: linkedLabel })}
      />
    );
  }
  if (missing && resolved === null) {
    const unknown = unknownThreadLinkLabel(props.link, props.environmentId, messages);
    return <UnresolvedChip label={props.label ?? unknown} tooltip={unknown} />;
  }
  const ref = resolved?.ref ?? writtenRef;
  const title = resolved?.metadata.title.trim() || props.label || gt("Thread");
  const openFromThread = () => {
    if (
      panelRef === null ||
      ref.environmentId !== panelRef.environmentId ||
      ref.threadId === panelRef.threadId
    )
      return false;

    const navigateTo = (target: ScopedThreadRef) => {
      void navigate({ to: "/$environmentId/$threadId", params: buildThreadRouteParams(target) });
    };
    const openTab = () =>
      openSideThread({
        threadRef: ref,
        panelRef,
        intent: "primary",
        navigate: navigateTo,
      });
    if (written !== null) {
      if (sideThreadKindOf(written) === null) {
        return false;
      }
      openTab();
      return true;
    }

    // Settled children can be omitted from the shell. Read their lineage before routing.
    const location = router.latestLocation;
    void loadFamily({
      environmentId: ref.environmentId,
      input: { threadId: ref.threadId },
    }).then((result) => {
      if (router.latestLocation !== location) return;
      const shell =
        result._tag === "Success"
          ? result.value.threads.find((thread) => thread.id === ref.threadId)
          : undefined;
      if (sideThreadKindOf(shell) !== null) openTab();
      else navigateTo(ref);
    });
    return true;
  };

  return (
    <ThreadContextChip
      record={{ ...ref, title }}
      projectId={resolved?.metadata.projectId ?? null}
      onOpen={openFromThread}
      copyMarkdown={formatHostedThreadLink(ref, title, configuredHostedAppUrl())}
    />
  );
}
