// oxlint-disable effecttsgo/node-builtin-import -- lit le fichier source de T3.
import * as NodeFS from "node:fs";
import { expect, it } from "vite-plus/test";

import { foldersInside, pathFrom, topFolder } from "./folders";

const brain = "C:\\Users\\x\\Desktop\\Brain";

it("part du projet le plus haut, même depuis un sous-dossier", () => {
  const roots = [`${brain}\\a\\b`, brain, `${brain}\\a`, "C:\\Autre"];
  expect(topFolder(`${brain}\\a\\b`, roots)).toBe(brain);
  expect(topFolder("C:\\Autre", roots)).toBe("C:\\Autre");
  // Un nom qui commence pareil n'est pas un sous-dossier.
  expect(topFolder(`${brain}2`, roots)).toBe(`${brain}2`);
});

it("liste le dossier, ses sous-dossiers visibles et les projets plus profonds, sans doublon", () => {
  expect(
    foldersInside(
      brain,
      [`${brain}\\.git`, `${brain}\\a`, `${brain}\\c`],
      [brain, `${brain}\\A`, `${brain}\\a\\b`, "C:\\Autre"],
    ),
  ).toEqual([brain, `${brain}\\a`, `${brain}\\c`, `${brain}\\a\\b`]);
  expect(pathFrom(brain, `${brain}\\a\\b`)).toBe("a/b");
});

it("la barre d'une nouvelle conversation garde le bouton (J3)", () => {
  const toolbar = NodeFS.readFileSync(
    new URL("../../components/BranchToolbar.tsx", import.meta.url),
    "utf8",
  );
  expect(toolbar).toContain("<JarvisFolderPicker");
});
