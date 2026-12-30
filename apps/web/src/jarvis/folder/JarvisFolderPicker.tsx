// [Jarvis] J3 : le bouton qui choisit dans quel dossier part une nouvelle conversation.
import { scopeProjectRef } from "@t3tools/client-runtime/environment";
import { thrownErrorMessage } from "@t3tools/client-runtime/errors";
import {
  findProjectByPath,
  inferProjectTitleFromPath,
  isScratchProject,
} from "@t3tools/client-runtime/state/projects";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentProject } from "@t3tools/client-runtime/state/shell";
import { useMessages } from "gt-react";
import { FolderInputIcon, FolderPlusIcon } from "lucide-react";
import { useState } from "react";

import { openCommandPalette } from "../../commandPaletteBus";
import { useComposerMenuProps } from "../../components/chat/composerEventScope";
import { ComposerControl } from "../../components/chat/ComposerControl";
import { ComposerContextLabel } from "../../components/ComposerContextLabel";
import {
  Menu,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuPopup,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "../../components/ui/menu";
import { toastManager } from "../../components/ui/toast";
import { type DraftId, useComposerDraftStore } from "../../composerDraftStore";
import { useNewThreadHandler } from "../../hooks/useHandleNewThread";
import { useScratchProject } from "../../hooks/useScratchProject";
import { moveDraftToProject } from "../../lib/moveDraftToProject";
import { newProjectId } from "../../lib/utils";
import { useProjects, waitForProject } from "../../state/entities";
import { filesystemEnvironment } from "../../state/filesystem";
import { projectEnvironment } from "../../state/projects";
import { useEnvironmentQuery } from "../../state/query";
import { useAtomCommand } from "../../state/use-atom-command";
import { foldersInside, pathFrom, topFolder } from "./folders";

export function JarvisFolderPicker({
  draftId,
  project,
}: {
  readonly draftId: DraftId;
  readonly project: EnvironmentProject;
}) {
  const { environmentId } = project;
  const m = useMessages();
  const [isOpen, setIsOpen] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const menuProps = useComposerMenuProps();
  const openDraft = useNewThreadHandler();
  const createProject = useAtomCommand(projectEnvironment.create, { reportFailure: false });
  const { scratchWorkspaceRootFor } = useScratchProject();
  const scratchRoot = scratchWorkspaceRootFor(environmentId);

  const projects = useProjects().filter(
    (entry) => entry.environmentId === environmentId && !isScratchProject(entry, scratchRoot),
  );
  const isScratch = isScratchProject(project, scratchRoot);
  const roots = projects.map(({ workspaceRoot }) => workspaceRoot);
  const top = isScratch ? null : topFolder(project.workspaceRoot, roots);
  // Les sous-dossiers ne sont lus qu'à l'ouverture du menu.
  const browse = useEnvironmentQuery(
    isOpen && top !== null
      ? filesystemEnvironment.browse({
          environmentId,
          input: { partialPath: `${top.replace(/[\\/]+$/, "")}/` },
        })
      : null,
    m,
  );
  const inside =
    top === null
      ? []
      : foldersInside(
          top,
          (browse.data?.entries ?? []).map(({ fullPath }) => fullPath),
          roots,
        );
  const others = projects.filter(
    ({ workspaceRoot }) =>
      findProjectByPath(
        inside.map((cwd) => ({ cwd })),
        workspaceRoot,
      ) === undefined,
  );
  const current = [...inside, ...roots].find(
    (path) => findProjectByPath([project], path) !== undefined,
  );

  const openIn = async (target: EnvironmentProject) => {
    if (moveDraftToProject(draftId, target)) return;
    const group = useComposerDraftStore.getState().getDraftSession(draftId)?.group;
    const ref = scopeProjectRef(target.environmentId, target.id);
    await (group ? openDraft(ref, { group }) : openDraft(ref));
  };

  const pick = async (folder: string) => {
    if (isMoving || findProjectByPath([project], folder)) return;
    setIsMoving(true);
    try {
      const known = findProjectByPath(projects, folder);
      if (known) return await openIn(known);
      const projectId = newProjectId();
      const created = await createProject({
        environmentId,
        input: {
          projectId,
          title: inferProjectTitleFromPath(folder),
          workspaceRoot: folder,
          defaultModelSelection: null,
        },
      });
      if (created._tag === "Failure") {
        if (isAtomCommandInterrupted(created)) return;
        throw squashAtomCommandFailure(created);
      }
      const synced = await waitForProject(scopeProjectRef(environmentId, projectId), 3_000).catch(
        () => null,
      );
      await openIn(synced ?? { ...created.value, environmentId });
    } catch (error) {
      toastManager.add({
        type: "error",
        title: "Could not open this folder",
        description: thrownErrorMessage(error, m) ?? "An error occurred.",
      });
    } finally {
      setIsMoving(false);
    }
  };

  return (
    <Menu open={isOpen} onOpenChange={setIsOpen}>
      <MenuTrigger
        render={<ComposerControl size="xs" />}
        className="min-w-0 shrink"
        disabled={isMoving}
        aria-label="Folder of this conversation"
        title={isScratch ? undefined : project.workspaceRoot}
        data-composer-context-control
        data-jarvis="J3"
      >
        <FolderInputIcon className="size-3 shrink-0" />
        <ComposerContextLabel>
          {isScratch ? "No folder" : inferProjectTitleFromPath(project.workspaceRoot)}
        </ComposerContextLabel>
      </MenuTrigger>
      <MenuPopup align="center" side="top" className="max-h-96 w-64" {...menuProps}>
        <MenuRadioGroup value={current ?? ""} onValueChange={(folder) => void pick(folder)}>
          {top === null ? null : (
            <MenuGroup>
              <MenuGroupLabel>{inferProjectTitleFromPath(top)}</MenuGroupLabel>
              {inside.map((folder) => (
                <MenuRadioItem key={folder} value={folder} closeOnClick title={folder}>
                  <span className="block min-w-0 truncate">
                    {folder === top ? "The whole folder" : pathFrom(top, folder)}
                  </span>
                </MenuRadioItem>
              ))}
            </MenuGroup>
          )}
          {others.length === 0 ? null : (
            <MenuGroup>
              <MenuGroupLabel>{top === null ? "Projects" : "Other projects"}</MenuGroupLabel>
              {others.map(({ id, title, workspaceRoot }) => (
                <MenuRadioItem key={id} value={workspaceRoot} closeOnClick title={workspaceRoot}>
                  <span className="block min-w-0 truncate">{title}</span>
                </MenuRadioItem>
              ))}
            </MenuGroup>
          )}
        </MenuRadioGroup>
        {browse.error ? <p className="px-2 py-1 text-destructive text-xs">{browse.error}</p> : null}
        <MenuSeparator />
        <MenuItem onClick={() => openCommandPalette({ open: "add-project", draftId })}>
          <FolderPlusIcon className="size-3.5" />
          Another folder…
        </MenuItem>
      </MenuPopup>
    </Menu>
  );
}
