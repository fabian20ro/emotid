import type { Plugin } from 'vite'

interface Chunk {
  fileName: string
  isEntry: boolean
  imports: string[]
  modules: Record<string, unknown>
}

export function assertCatalogDeferred(chunks: Chunk[]) {
  // Lazy chunks also ship to every offline installation.
  for (const chunk of chunks) {
    for (const id of Object.keys(chunk.modules)) {
      if (/\/node_modules\/(?:framer-motion|motion-dom|motion-utils)\//.test(id.replaceAll('\\', '/'))) {
        throw new Error(`Animation runtime (motion) in production: ${chunk.fileName}`)
      }
    }
  }
  const byFile = new Map(chunks.map((chunk) => [chunk.fileName, chunk]))
  const seen = new Set<string>()
  function visit(chunk: Chunk) {
    if (seen.has(chunk.fileName)) return
    seen.add(chunk.fileName)
    for (const id of Object.keys(chunk.modules)) {
      const path = id.replaceAll('\\', '/')
      if (/\/src\/models\/catalog\/index\.ts(?:\?|$)/.test(path)) {
        throw new Error(`Full catalog on startup path: ${chunk.fileName}`)
      }
    }
    for (const imported of chunk.imports) {
      const dependency = byFile.get(imported)
      if (dependency) visit(dependency)
    }
  }
  chunks.filter((chunk) => chunk.isEntry).forEach(visit)
}

export function catalogStartupGuard(): Plugin {
  return {
    name: 'catalog-startup-guard',
    apply: 'build',
    generateBundle(_options, bundle) {
      assertCatalogDeferred(Object.values(bundle).filter((item) => item.type === 'chunk'))
    },
  }
}
