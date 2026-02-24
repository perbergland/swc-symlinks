# Bug: `jsc.baseUrl` canonicalizes symlinked source file paths

Setting `jsc.baseUrl` in `builtin:swc-loader` causes SWC to resolve symlinks to their real paths via `canonicalize()`, breaking rspack's `resolve.symlinks: false` setting.

## Setup

```
shared/
  source.ts          # imports ./dep (dep.ts does NOT exist here)
server/
  source.ts          # symlink -> ../shared/source.ts
  dep.ts             # exists here
src/
  index.ts           # imports ../server/source
```

With `resolve.symlinks: false`, imports in `server/source.ts` should resolve relative to `server/` (the symlink location), not `shared/` (the real location). So `./dep` should find `server/dep.ts`.

## Reproduction

```bash
npm install
npm run setup    # creates the symlink
npm run build    # works (no baseUrl)
npm run build:baseurl  # FAILS (has baseUrl)
```

## Expected

Both builds succeed. `resolve.symlinks: false` should preserve symlink paths regardless of SWC config.

## Actual

`npm run build:baseurl` fails:

```
Module not found: Can't resolve './dep' in '.../shared'
```

SWC resolves the symlink `server/source.ts` to its real path `shared/source.ts`, then `./dep` is looked up in `shared/` where it doesn't exist.

## The only difference between the two configs

```js
// rspack.config.js (works)
options: {
  jsc: { parser: { syntax: 'typescript' } }
}

// rspack-with-baseurl.config.js (fails)
options: {
  jsc: {
    baseUrl: __dirname,  // <-- adding this breaks symlinks
    parser: { syntax: 'typescript' }
  }
}
```

## Root cause

In [`swc_ecma_transforms_module/src/path.rs`](https://github.com/swc-project/swc/blob/main/crates/swc_ecma_transforms_module/src/path.rs) (around line 270):

```rust
// Bazel uses symlink
// https://github.com/swc-project/swc/issues/8265
if let FileName::Real(resolved) = &target.filename {
    if let Ok(orig) = canonicalize(resolved) {
        target.filename = FileName::Real(orig);
    }
}
```

`canonicalize()` unconditionally resolves symlinks when `baseUrl` is set (which triggers creation of `NodeImportResolver`). Without `baseUrl`, no resolver is created and no canonicalization occurs.

## Related issues

- [#8265](https://github.com/swc-project/swc/issues/8265) — Bazel sandbox symlinks (same `canonicalize()` code, fixed by PR #8297 but canonicalize is still present)
- [#4057](https://github.com/swc-project/swc/issues/4057) — Symlinked node_modules resolved to relative paths
- [PR #6716](https://github.com/swc-project/swc/pull/6716) — Earlier fix attempt, reverted because it broke Bazel

## Suggested fix

Add a `preserveSymlinks` option to SWC's `NodeImportResolver` that skips `canonicalize()` when enabled, allowing bundlers with `resolve.symlinks: false` to work correctly.
