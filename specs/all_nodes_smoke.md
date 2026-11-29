# Comprehensive All-AST-Nodes & Black-Box Emission/Compilation Test

## Target & Reference Files
- Target test file to create: `tests/all_nodes_emission.test.ts`
- Reference source files (inspect full implementations before writing any code):
  - `src/schemas.ts`
  - `src/emitter/ts_emitter.ts`
  - `src/compiler/compiler_guard.ts`

## Anti-Hallucination & Grounding Rules
1. **Read Exact Exports First:** Do NOT guess function names, parameter types, or return types from `src/emitter/ts_emitter.ts` or `src/compiler/compiler_guard.ts`. Use the exact exported function signatures and types defined in those two files (remembering `.js` extensions on relative imports, e.g., `../src/schemas.js`, `../src/emitter/ts_emitter.js`, `../src/compiler/compiler_guard.js`).
2. **Read Exact Discriminated-Union Variants First:** Inspect every single `z.object({ type: z.literal('...') })` member of `ASTNodeSchema` in `src/schemas.ts` and every `case '...'` branch in `src/emitter/ts_emitter.ts` so zero node types are missed and zero non-existent fields are invented.
3. **Declare Every Variable Before Use:** Inside the synthetic AST fixture(s), ensure every identifier referenced in any `ExpressionBlock` or Black Box node argument (such as `connection`, `wallet`, `db`, `redis`, `tx`, `sig`, `slot`, `encoded`, `decoded`, `filePath`) is declared first via a preceding variable-declaration `ExpressionBlock` statement in the enclosing `ModuleContainer` or function `body` so `verifyTypeScriptCompilation()` passes with zero `TS2304` errors.

## Test Requirements
1. Construct one or more valid `ModuleContainer` AST fixtures validated with `ASTNodeSchema.parse()` that together cover **100% of the `type` variants** in `ASTNodeSchema` (all structural blocks, control-flow blocks, error-handling blocks, and every Solana, SQLite, Redis, `bs58`, `dotenv`, and filesystem Black Box node).
2. Run each fixture through the emitter in `src/emitter/ts_emitter.ts` and assert that expected imports and emitted constructs are present.
3. Run the emitted TypeScript string through the compiler guard in `src/compiler/compiler_guard.ts` and assert that TypeScript compilation succeeds with zero diagnostics.
