import * as esbuild from 'esbuild'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')

const alias = {
  name: 'alias-at',
  setup(build) {
    build.onResolve({ filter: /^@\// }, async (args) => {
      const target = path.join(root, 'src', args.path.slice(2))
      const r = await build.resolve(target, { resolveDir: root, kind: args.kind })
      if (r.errors.length) return { errors: r.errors }
      return { path: r.path }
    })
  },
}

await esbuild.build({
  entryPoints: [path.join(root, 'src/lib/progressSync.js')],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  outfile: path.join(root, 'scripts/.sync-bundle.mjs'),
  plugins: [alias],
  define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env.DEV': 'false' },
  logLevel: 'silent',
})

/* Стор аркады отдельным бандлом — для scripts/arcade-test.mjs (покупки бустеров и кликер-пасс) */
await esbuild.build({
  entryPoints: [path.join(root, 'src/store/useArcade.js')],
  bundle: true,
  format: 'esm',
  platform: 'browser',
  outfile: path.join(root, 'scripts/.arcade-bundle.mjs'),
  plugins: [alias],
  define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env.DEV': 'false' },
  logLevel: 'silent',
})
