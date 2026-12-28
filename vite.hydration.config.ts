import { mergeConfig } from 'vite'
import base from './vite.config.ts'
import { hydrationInstrumentation } from './scripts/hydration-instrumentation.ts'

export default mergeConfig(base, {
  plugins: [hydrationInstrumentation(process.cwd())],
  build: { outDir: '.history-hydration-build', emptyOutDir: true },
})
