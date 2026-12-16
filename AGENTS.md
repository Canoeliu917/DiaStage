# Agent Instructions — `pascalorg/editor`

Public, open-source home of `@pascal-app/{core,viewer,editor,mcp}` and the standalone editor app. Consumed both as npm packages and (in `pascalorg/private-editor`) as a git submodule.

## Repo Shape

| Path | Purpose |
|---|---|
| `packages/core` | Scene graph, node schemas, stores, event bus, core systems — pure logic, no Three.js |
| `packages/viewer` | Standalone 3D canvas: renderers, viewer systems, presentation state |
| `packages/editor` | Editor UI components reused by the standalone app and embedders |
| `packages/mcp` | MCP server and scene storage adapters |
| `apps/editor` | Standalone editor app — composes `viewer` + `editor` + tools |

## Where to look

- **DiaStage 线稿** — 制作或修改场景、人物、图标和界面线条前，先查看[唯一标准草图](docs/dia-sketch-master.jpg)及[用笔与验收规则](docs/dia-ink-yarn-web-language.md)。所有新稿沿用原图笔触，禁止另创画风。

- **Architecture rules** — `wiki/architecture/` (read on demand; index in `wiki/architecture/README.md`).
- **Skills (ready workflows)** — `.agents/skills/<name>/SKILL.md`. Same content is reachable as `.claude/skills/`, `.cursor/skills/`, `.codex/skills/` (symlinks to `.agents/skills/`).
- **Repo orientation for humans** — `README.md`, `SETUP.md`, `CONTRIBUTING.md`.

`CLAUDE.md`, `GEMINI.md`, and `.github/copilot-instructions.md` are symlinks to this file. Codex reads this file directly.

## DiaStage work continuation

When the user says `繼續工作` or `继续工作` in this project, follow [the continuation rule](.cursor/rules/diastage-continuation.mdc) and read the latest [release TODO](docs/diastage-release-todo.md). Resume the first remaining executable item without asking the user to repeat the project history. This applies across computers; confirm the checkout, current access and live state before relying on a previous machine's environment.

## Layer Boundaries (read once, internalise)

- **`packages/core`** owns domain data and pure logic. It must not import Three.js, `packages/viewer`, `apps/editor`, rendering/UI concepts, tools, modes, phases, or view-specific concepts such as floorplan or paint preview.
- **`packages/viewer`** owns the standalone 3D canvas, renderers, viewer systems, and genuine presentation state. It must not know about `useEditor`, editor tools, phases, modes, paint mode, floorplan state, or editor-only presentation vocabulary.
- **`apps/editor`** owns the editing experience: tools, `useEditor`, panels, floorplan helpers, paint mode, keyboard shortcuts, command palette, action menus, cursor badges, and editor-only overlays. Editor features are injected into `<Viewer>` via props and children.

Details, examples, and rationale live in `wiki/architecture/layers.md`, `wiki/architecture/viewer-isolation.md`, `wiki/architecture/systems.md`, `wiki/architecture/renderers.md`, `wiki/architecture/tools.md`.

## When making architecture-sensitive changes

Read the relevant page in `wiki/architecture/` **before** writing code. The page list lives in `wiki/architecture/README.md`. As a minimum:

- Adding a node type → `node-schemas.md`, `renderers.md`, `systems.md`
- Adding a tool → `tools.md`, `spatial-queries.md`, `events.md`
- Adding / changing a placement or move interaction → `tools.md` ("2D ↔ 3D behavioral parity": applicable behaviors must exist in both views; port the change to the sibling 2D/3D file in the same PR)
- Adding a system → `systems.md`, `scene-registry.md`
- Anything in `packages/viewer` → `viewer-isolation.md`, `layers.md`
- Anything touching selection → `selection-managers.md`, `scene-registry.md`, `events.md`

## When tuning Dia language understanding

**DiaMotif is the highest-priority shared knowledge, reasoning, and training/evaluation program for the DIA series.** Start DIA AI and language work at [DiaMotif](DiaMotif/README.md). Keep book research, source provenance, language evals, sanitized user corrections, experiments, and beta results under that entry point. Future work must append evidence and unresolved cases there; do not call bibliography discovery, synthetic tests, or model output human validation or completed model training. Preserve the current product scope and human adoption boundary.

Invoke the `dia-language-trainer` skill (`.agents/skills/dia-language-trainer/SKILL.md`) whenever the user reports that Dia misunderstood a phrase, asks Dia to learn vocabulary, or requests changes to camera/view, placement, spatial-relation, scene-composition, or object-operation language understanding. The skill owns the correction → contrast pair → eval → smallest safe implementation loop. Do not patch one phrase directly without adding a reusable semantic boundary and regression case.

## When reviewing a PR

Invoke the `review-architecture` skill (`.agents/skills/review-architecture/SKILL.md`). It loads the required architecture pages, fetches the diff, classifies each new file by layer, and reports findings grouped by severity.

## Operating rules

- Read the full file before editing. Plan all changes, then make one complete edit.
- When the user corrects you, stop and re-read their message.
- After two consecutive tool failures, stop and change approach.
- Don't introduce backwards-compatibility shims, dead code, or speculative abstractions.
- Don't write new comments unless they explain a non-obvious *why*.
