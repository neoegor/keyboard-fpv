# Working on Keyboard FPV

Read `DESIGN.md` for the current game design. Keep it up to date as decisions change.

## Collaboration

- Prioritise flight feel and fast playtesting. Egor will fly the simulator and give feedback; handle design and implementation independently unless he asks for a walkthrough.
- Keep keyboard behaviour separate from drone physics so control experiments can be compared against a stable flight model.
- Keep replies short. Explain what changed for the pilot, how to try it and which settings to tune. Ask before adding dependencies.
- Only commit to Git when Egor explicitly asks.

## Code

- Write strict TypeScript in a C-like style: plain data, standalone functions, explicit state passing and straightforward control flow. Mutate state where useful.
- No application-defined classes. Library types such as Three.js `Vector3` and `Quaternion` are fine.
- Use `camelCase` for functions and variables, `PascalCase` for types and `UPPER_SNAKE_CASE` for named constants and enum members. Prefer numeric enums for named choices.
- Comment only when the reason behind a decision is tricky to infer from the code.
- Leave a blank line before a standalone `return` when it follows other statements. Use `if (condition) return ...;` for simple guards.
- Prefer implementing game mechanics ourselves. Use existing libraries where they clearly earn their place. Avoid speculative abstractions.
- Keep simulation independent of the browser and renderer. Three.js maths is allowed; scene objects, cameras and meshes belong to the renderer.
