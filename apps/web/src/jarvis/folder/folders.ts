// [Jarvis] J3 : ce que propose le bouton de dossier d'une nouvelle conversation.
import { isSameOrInsideProjectPath, normalizeProjectPathForComparison } from "@t3tools/shared/path";

const isSame = (left: string, right: string) =>
  normalizeProjectPathForComparison(left) === normalizeProjectPathForComparison(right);

/** Le projet le plus haut qui contient `current` : on montre ses sous-dossiers, même depuis l'un d'eux. */
export function topFolder(current: string, roots: ReadonlyArray<string>): string {
  return roots.reduce((top, root) => (isSameOrInsideProjectPath(root, top) ? root : top), current);
}

/** Dans `top` : lui-même, ses sous-dossiers visibles, puis les projets rangés plus profond. */
export function foldersInside(
  top: string,
  subfolders: ReadonlyArray<string>,
  roots: ReadonlyArray<string>,
): string[] {
  const listed = [top, ...subfolders.filter((path) => !/[\\/]\.[^\\/]*$/.test(path))];
  const deeper = roots.filter(
    (root) => isSameOrInsideProjectPath(top, root) && !listed.some((path) => isSame(path, root)),
  );
  return [...listed, ...deeper];
}

/** Le chemin depuis `top`, pour distinguer deux dossiers du même nom. */
export function pathFrom(top: string, folder: string): string {
  return folder
    .slice(top.length)
    .replace(/^[\\/]+/, "")
    .replaceAll("\\", "/");
}
