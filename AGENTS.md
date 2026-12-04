# Repository Guidelines

## Product Direction

ORTAQ is a Russian-language educational platform for students and anyone who wants to understand their rights and learn how to exercise them in everyday situations.

- The planned «Вопрос–ответ» tab will let users ask an AI assistant questions about their rights and receive plain-language explanations.
- The platform will include two ORTAQ games where players can apply what they learn by making choices in interactive scenarios.

## Project Structure

The existing «Первая смена» demo is an interactive story about a student's first job. Vite loads it from `cafe-demo.html`, and `src/phaser/demo/main.ts` connects the Phaser café scene, React interface, and Zustand store.

- Edit movement and animation in `src/phaser/CafeScene.ts`. When embedding the scene, call `connectCafeStore` before `mountCafe` and invoke the returned cleanup function on unmount.
- In `src/phaser/demo/`, edit dialogue and document text in `script.json`, choices and scoring in `story.ts`, and progress and restart behavior in `store.ts`. React components and their styles live alongside these files.
- Store café artwork in `public/assets/cafe/`. Preserve the 400 × 240 room layers and 32 × 48 character frames when replacing sprites.

## Development Commands

Run these commands from the repository root.

- `npm ci` installs dependencies from `package-lock.json`.
- `npm run dev` starts Vite and opens `/cafe-demo.html`.
- `npm run typecheck` checks strict TypeScript types without emitting files.
- `npm run build` runs the type check and writes the Vite build to `dist/`.

## Coding Style

Match the existing two-space indentation. Use ES module imports, single quotes, and omit trailing semicolons in TypeScript. Use PascalCase for components and classes (`ContractReview.tsx`, `CafeScene.ts`), camelCase for functions and state fields, and kebab-case for multiword stylesheets (`contract-review.css`). The repository has no configured linter or formatter.

## Testing

The project has no automated test suite, test naming convention, or coverage threshold. Run the build, then exercise the changed path in the browser. For story changes, play through the affected choices and check the resulting documents and score. For scene changes, select «Поговорить», restart while the character is walking, and verify that you can start the conversation again.

## Commits and Pull Requests

The only commit subject so far is `first version`. Use a short subject describing the change, such as `Fix restart during café approach`. In a pull request, describe the player-visible effect, list the checks performed, and link any related issue. Include a screenshot for visual changes.
