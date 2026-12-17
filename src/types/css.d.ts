// Next.js declares CSS Modules (*.module.css) but not global stylesheets.
// This lets `import '@/styles/globals.css'` type-check when side-effect imports
// are checked (noUncheckedSideEffectImports, on by default from TypeScript 6,
// which recent editors already use).
declare module '*.css'
