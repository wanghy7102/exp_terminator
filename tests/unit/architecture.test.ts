import { ESLint } from "eslint";
import { expect, it } from "vitest";

const lint = new ESLint();

it.each([
  "src/config.ts",
  "src/config/Example.ts",
  "src/entities/Example.ts",
  "src/game/Example.ts",
  "src/utils/Example.ts",
  "src/events/Example.ts",
])("keeps browser adapters and wall time out of %s", async (filePath) => {
  const [result] = await lint.lintText(
    'import Phaser from "phaser"; export const time = Date.now(); export const scene = Phaser.Scene;',
    { filePath },
  );
  expect(result?.messages.map((message) => message.ruleId)).toEqual([
    "no-restricted-imports",
    "no-restricted-globals",
  ]);
});

it("permits event types while rejecting peer entity dependencies", async () => {
  const [result] = await lint.lintText(
    'import type {Events} from "../events/types"; import {Peer} from "./Peer"; export type Example = Events | Peer;',
    { filePath: "src/entities/Example.ts" },
  );
  expect(result?.messages).toMatchObject([
    { ruleId: "no-restricted-imports", column: 46 },
  ]);
});
