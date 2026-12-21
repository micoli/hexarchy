import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { BUILDINGS } from './buildings.ts'
import { writeGlb } from './glb.ts'
import { palette } from './kit.ts'
import { triangleCount } from './mesh.ts'
import { UNITS } from './units.ts'

const TRIANGLE_BUDGET = 1500
const outRoot = process.env.MODELS_OUT ?? resolve(import.meta.dirname, '../../public/models')
const GROUPS = [
  { dir: 'units', models: UNITS },
  { dir: 'buildings', models: BUILDINGS },
]
const names = process.argv.slice(2)

const unknown = names.filter((name) => GROUPS.every(({ models }) => !(name in models)))
if (unknown.length > 0) {
  console.error(`unknown models: ${unknown.join(', ')}`)
  process.exit(1)
}

for (const { dir, models } of GROUPS) {
  const outDir = resolve(outRoot, dir)
  mkdirSync(outDir, { recursive: true })
  for (const name of Object.keys(models).filter((name) => names.length === 0 || names.includes(name))) {
    const parts = models[name]!()
    const triangles = await writeGlb(resolve(outDir, `${name}.glb`), name, parts, palette)
    const status = triangleCount(parts) > TRIANGLE_BUDGET ? 'OVER BUDGET' : 'ok'
    console.log(`${dir}/${name}: ${triangles} tris (${status})`)
  }
}
