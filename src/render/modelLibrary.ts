import { type BufferGeometry, DoubleSide, type Mesh, MeshLambertMaterial, type MeshStandardMaterial, type Object3D, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const TEAM_NODE = 'team'
// Nodes the game spins around their pivot.
const SPINNER_NODES = ['rotor', 'dish', 'core', 'orb', 'gem']

export interface Spinner {
  // Geometry is centred on its pivot, which sits in the model space.
  geometry: BufferGeometry
  pivot: Vector3
}

export interface ModelParts {
  // Geometry painted with the palette texture as is.
  body: BufferGeometry | null
  // Geometry tinted with the camp colour.
  team: BufferGeometry | null
  spinners: Spinner[]
  material: MeshLambertMaterial
}

const hasAncestor = (object: Object3D, matches: (name: string) => boolean) => {
  for (let node: Object3D | null = object; node; node = node.parent) if (matches(node.name)) return true
  return false
}

const merge = (geometries: BufferGeometry[]) => (geometries.length === 0 ? null : mergeGeometries(geometries, false))

const loader = new GLTFLoader()

export const loadModel = async (url: string): Promise<ModelParts> => {
  const { scene } = await loader.loadAsync(url)
  scene.updateMatrixWorld(true)
  const body: BufferGeometry[] = []
  const team: BufferGeometry[] = []
  const spinners: Spinner[] = []
  let source: MeshStandardMaterial | null = null
  scene.traverse((object) => {
    const mesh = object as Mesh
    if (!mesh.isMesh) return
    source ??= mesh.material as MeshStandardMaterial
    if (hasAncestor(mesh, (name) => SPINNER_NODES.some((spinner) => name.startsWith(spinner)))) {
      spinners.push({ geometry: mesh.geometry.clone(), pivot: new Vector3().setFromMatrixPosition(mesh.matrixWorld) })
      return
    }
    const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
    ;(hasAncestor(mesh, (name) => name === TEAM_NODE) ? team : body).push(geometry)
  })
  const palette = source as MeshStandardMaterial | null
  const material = new MeshLambertMaterial({
    map: palette?.map ?? null,
    emissiveMap: palette?.emissiveMap ?? null,
    emissive: palette?.emissiveMap ? 0xffffff : 0x000000,
    side: DoubleSide,
  })
  return { body: merge(body), team: merge(team), spinners, material }
}
