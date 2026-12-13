# Devin Desktop 中文本地化维护项目 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a maintainable Chinese localization patch for Devin Desktop 1.141.2 that favors accurate core-UI translations over broad machine translation.

**Architecture:** Start from the MIT-licensed `devin-zh` implementation, keep its backup/commit/rollback mechanics, replace obsolete bundle targeting with the current workbench/session entry bundles, disable obsolete i18next injection, add shadow-DOM-aware DOM translation, and curate translation data through glossary-driven quality tests.

**Tech Stack:** Node.js 22+, CommonJS, acorn, headless Chrome/Edge DOM tests, GitHub CLI.

**Spec:** User-approved direction: “少翻但翻准，优先核心 UI；不确定的长句保留英文”; create and maintain a GitHub repository under `thetengda`.

## Global Constraints

- Must support the installed Devin Desktop 1.141.2 layout on Windows.
- Must not translate chat content, Markdown, code, terminals, editors, inputs, or user-generated content.
- Must keep product names and controlled terminology consistent (`Devin`, `Cascade`, `MCP`, `ACU`, `Review`, `Plan`, `Supercomplete`).
- Must never translate `credits` as `致谢`; use `额度` where appropriate.
- Must preserve `{0}`, `{1}`, `{{name}}`-style placeholders.
- Must be restorable and must update `product.json` checksums only for files it modifies.
- Must not clobber files changed by a Devin update.

## Review Focus

- Shadow DOM UI text should be translated when the host application renders inside open shadow roots.
- Obsolete `windsurf-chat-client/index.js` must not be required on Devin 1.141.2.
- Machine-translated low-quality entries should be excluded unless reviewed.
- A failed patch must roll back already-written files.
- Restoring after a version/hash mismatch must refuse rather than overwrite newer files.

---

### Task 1: Baseline import and failing adaptation tests

**Files:**
- Create: `tools/test-current-targets.js`
- Modify: `package.json`
- Test: `tools/test-current-targets.js`

**Interfaces:**
- Produces: `npm run test:targets` validating target definitions and shadow-DOM runtime expectations.

- [x] Write tests asserting current targets are `vs/sessions/sessions.desktop.main.js` and `vs/workbench/workbench.desktop.main.js`, not `windsurf-chat-client/index.js`.
- [x] Write a DOM runtime test case proving open shadow roots are scanned.
- [x] Write translation quality tests for forbidden terminology (`credits=>致谢`, `Cascade=>级联`) and placeholder preservation.
- [x] Run tests and verify they fail against the imported baseline.

### Task 2: Adapt patch targets and runtime

**Files:**
- Modify: `lib/devin-files.js`, `lib/workflow.js`, `lib/dom-runtime.js`, `tools/test-runtime.js`
- Test: `tools/test-current-targets.js`, `tools/test-runtime.js`, `tools/test-workflow.js`

**Interfaces:**
- Consumes: existing `workflow.run(options)` and `buildRuntime(map)`.
- Produces: adapted `df.TARGETS`; runtime scans open shadow roots; workflow treats missing i18next init as expected, not a failure.

- [x] Update target list for Devin 1.141.2.
- [x] Adjust workflow so absent i18next init skips that layer but still applies DOM and language-pack layers.
- [x] Implement open-shadow-root scanning and observation.
- [x] Run target/workflow/runtime tests and fix failures.

### Task 3: Curate conservative translation data

**Files:**
- Create: `translations/TERMINOLOGY.md`, `tools/check-translation-quality.js`
- Modify: `translations/corrections.json`, `tools/build-dom-dict.js`, `translations/main.i18n.json`
- Test: `tools/check-translation-quality.js`

**Interfaces:**
- Produces: `npm run check:translations` enforcing glossary, forbidden translations, placeholders, and conservative length policy.

- [x] Build a small high-confidence DOM dictionary focused on core UI labels/buttons/menus.
- [x] Normalize NLS terminology and remove or mark uncertain long machine translations.
- [x] Add automated quality gates.
- [x] Run quality tests until green.

### Task 4: Documentation, package metadata, and release preparation

**Files:**
- Modify: `README.md`, `package.json`, `CHANGELOG.md`, `LICENSE`, `RELEASING.md`
- Test: `npm test`

**Interfaces:**
- Produces: a repository a maintainer can clone, test, build, apply, and restore.

- [x] Rewrite README for this fork/project, including risks, support scope, install/restore, translation contribution workflow, and upstream attribution.
- [x] Update package name/display metadata while preserving upstream copyright attribution.
- [x] Run full test suite and packaging validation.

### Task 5: GitHub publication and local application

**Files:**
- Modify: none in project after release preparation unless verification finds issues

**Interfaces:**
- Produces: public GitHub repository `thetengda/devin-desktop-zh` with initial commit.

- [x] Commit all changes locally.
- [x] Create GitHub repository with `gh repo create thetengda/devin-desktop-zh --public --source . --remote origin --push`.
- [x] Verify repository exists.
- [x] Ask the user before applying the patch to the live Devin installation; if approved, run apply and report the required full restart.
