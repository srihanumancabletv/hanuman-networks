'use client'

import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'

const AMBER = '#f6a94a'
const MINT = '#67e0be'

type SignalSceneCanvasProps = {
  active: boolean
  reducedMotion: boolean
  onReady?: () => void
}

type Fiber = {
  curve: THREE.CatmullRomCurve3
  speed: number
  offset: number
  accent: string
}

function useGlowTexture(color: string) {
  return useMemo(() => {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const context = canvas.getContext('2d')
    if (!context) return null

    const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128)
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)')
    gradient.addColorStop(0.18, color)
    gradient.addColorStop(0.5, 'rgba(20, 12, 2, 0.35)')
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 256, 256)

    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }, [color])
}

function CoreGlow() {
  const texture = useGlowTexture(AMBER)
  if (!texture) return null

  return (
    <sprite scale={[5.4, 5.4, 1]} position={[0, 0, -0.8]} renderOrder={-1}>
      <spriteMaterial
        map={texture}
        transparent
        opacity={0.68}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </sprite>
  )
}

function OrbitRing({
  radius,
  tube,
  tilt,
  spin,
  accent,
  accentStart,
  reducedMotion,
}: {
  radius: number
  tube: number
  tilt: [number, number, number]
  spin: number
  accent: string
  accentStart: number
  reducedMotion: boolean
}) {
  const spinner = useRef<THREE.Group>(null)

  useFrame((_, delta) => {
    if (!spinner.current || reducedMotion) return
    spinner.current.rotation.z += Math.min(delta, 0.05) * spin
  })

  return (
    <group rotation={tilt}>
      <group ref={spinner}>
        <mesh>
          <torusGeometry args={[radius, tube, 18, 180]} />
          <meshPhysicalMaterial
            color="#2b3e3a"
            metalness={0.92}
            roughness={0.2}
            clearcoat={0.9}
            clearcoatRoughness={0.14}
            envMapIntensity={1.5}
          />
        </mesh>

        <mesh>
          <torusGeometry args={[radius + tube * 0.58, tube * 0.14, 8, 180]} />
          <meshStandardMaterial
            color="#92a69f"
            metalness={0.95}
            roughness={0.24}
            envMapIntensity={1.7}
          />
        </mesh>

        <mesh>
          <torusGeometry args={[Math.max(radius - tube * 0.92, 0.2), tube * 0.2, 8, 180]} />
          <meshStandardMaterial color="#0b1413" metalness={0.8} roughness={0.42} />
        </mesh>

        <mesh rotation={[0, 0, accentStart]}>
          <torusGeometry args={[radius + tube * 0.92, tube * 0.28, 10, 96, Math.PI * 0.44]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>

        {[0, Math.PI].map((angle) => (
          <mesh
            key={angle}
            position={[Math.cos(angle) * radius, Math.sin(angle) * radius, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[tube * 1.85, tube * 1.85, tube * 2.5, 24]} />
            <meshStandardMaterial
              color="#425752"
              metalness={0.92}
              roughness={0.24}
              envMapIntensity={1.5}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function CoreModule({ reducedMotion }: { reducedMotion: boolean }) {
  const core = useRef<THREE.Group>(null)

  useFrame((_, delta) => {
    if (!core.current || reducedMotion) return
    const step = Math.min(delta, 0.05)
    core.current.rotation.y += step * 0.2
    core.current.rotation.x += step * 0.07
  })

  return (
    <group ref={core}>
      <mesh>
        <icosahedronGeometry args={[0.48, 1]} />
        <meshBasicMaterial color={AMBER} wireframe transparent opacity={0.7} toneMapped={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.19, 32, 32]} />
        <meshBasicMaterial color="#ffe3b5" toneMapped={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.36, 32, 32]} />
        <meshPhysicalMaterial
          color="#d18e3d"
          metalness={0.35}
          roughness={0.08}
          clearcoat={1}
          transparent
          opacity={0.42}
          emissive={AMBER}
          emissiveIntensity={1.05}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.72, 0.014, 8, 96]} />
        <meshBasicMaterial color={MINT} transparent opacity={0.62} toneMapped={false} />
      </mesh>
      <mesh rotation={[0.4, Math.PI / 2, 0.2]}>
        <torusGeometry args={[0.88, 0.011, 8, 96]} />
        <meshBasicMaterial color={MINT} transparent opacity={0.34} toneMapped={false} />
      </mesh>
    </group>
  )
}

function FiberLine({ fiber }: { fiber: Fiber }) {
  const geometry = useMemo(
    () => new THREE.TubeGeometry(fiber.curve, 80, 0.016, 6, false),
    [fiber.curve],
  )

  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial
        color={fiber.accent}
        transparent
        opacity={0.62}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  )
}

function FiberBundle({ reducedMotion }: { reducedMotion: boolean }) {
  const packets = useRef<Array<THREE.Mesh | null>>([])

  const fibers = useMemo<Fiber[]>(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const angle = (index / 7) * Math.PI * 2 + 0.35
        const side = index % 2 === 0 ? 1 : -1
        const start = new THREE.Vector3(
          Math.cos(angle) * 0.5,
          Math.sin(angle) * 0.36,
          side * 0.22,
        )
        const mid = new THREE.Vector3(
          Math.cos(angle) * 2.15,
          Math.sin(angle) * 1.2 + side * 0.34,
          Math.sin(index * 1.4) * 1.05,
        )
        const end = new THREE.Vector3(
          Math.cos(angle) * 4.6,
          Math.sin(angle) * 2.1 + (index % 3 - 1) * 0.5,
          Math.sin(index * 2.2) * 2.1 - 0.4,
        )

        return {
          curve: new THREE.CatmullRomCurve3([start, mid, end]),
          speed: 0.045 + (index % 4) * 0.012,
          offset: index / 7,
          accent: index % 3 === 0 ? AMBER : MINT,
        }
      }),
    [],
  )

  useFrame(({ clock }) => {
    if (reducedMotion) return

    fibers.forEach((fiber, fiberIndex) => {
      for (let packetIndex = 0; packetIndex < 2; packetIndex += 1) {
        const mesh = packets.current[fiberIndex * 2 + packetIndex]
        if (!mesh) continue

        const travel = (clock.elapsedTime * fiber.speed + fiber.offset + packetIndex * 0.44) % 1
        fiber.curve.getPointAt(travel, mesh.position)
        mesh.scale.setScalar(0.6 + Math.sin(travel * Math.PI) * 0.95)
      }
    })
  })

  return (
    <group>
      {fibers.map((fiber, index) => (
        <FiberLine key={index} fiber={fiber} />
      ))}

      {fibers.flatMap((fiber, fiberIndex) =>
        [0, 1].map((packetIndex) => (
          <mesh
            key={`${fiberIndex}-${packetIndex}`}
            ref={(node) => {
              packets.current[fiberIndex * 2 + packetIndex] = node
            }}
            position={fiber.curve.getPointAt((fiber.offset + packetIndex * 0.44) % 1)}
          >
            <sphereGeometry args={[0.046, 10, 10]} />
            <meshBasicMaterial
              color={packetIndex === 0 ? AMBER : '#c8fff0'}
              toneMapped={false}
            />
          </mesh>
        )),
      )}
    </group>
  )
}

function DustField({ reducedMotion }: { reducedMotion: boolean }) {
  const field = useRef<THREE.Points>(null)

  const positions = useMemo(() => {
    let seed = 42
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }

    const values = new Float32Array(170 * 3)
    for (let index = 0; index < 170; index += 1) {
      values[index * 3] = (random() - 0.5) * 12
      values[index * 3 + 1] = (random() - 0.5) * 7
      values[index * 3 + 2] = (random() - 0.5) * 7 - 2
    }
    return values
  }, [])

  useFrame((_, delta) => {
    if (!field.current || reducedMotion) return
    field.current.rotation.y += Math.min(delta, 0.05) * 0.014
  })

  return (
    <points ref={field}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#b7d5c9"
        size={0.026}
        transparent
        opacity={0.5}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  )
}

function SceneContent({
  reducedMotion,
}: {
  reducedMotion: boolean
}) {
  const rig = useRef<THREE.Group>(null)
  const spin = useRef(0)
  const { size } = useThree()
  const compact = size.width < 520

  useFrame((state, delta) => {
    if (!rig.current) return

    const step = Math.min(delta, 0.05)
    if (!reducedMotion) spin.current += step * 0.06

    const targetY = spin.current + state.pointer.x * 0.32
    const targetX = 0.08 + state.pointer.y * 0.12

    rig.current.rotation.y = THREE.MathUtils.damp(rig.current.rotation.y, targetY, 4, delta)
    rig.current.rotation.x = THREE.MathUtils.damp(rig.current.rotation.x, targetX, 4, delta)
  })

  return (
    <group
      ref={rig}
      scale={compact ? 0.82 : 1.06}
      position={compact ? [0, 0.06, 0] : [0.16, 0.04, 0]}
      rotation={[0.08, -0.35, 0]}
    >
      <CoreGlow />
      <CoreModule reducedMotion={reducedMotion} />

      <OrbitRing
        radius={1.22}
        tube={0.075}
        tilt={[1.12, 0.2, 0.3]}
        spin={0.16}
        accent={AMBER}
        accentStart={0.8}
        reducedMotion={reducedMotion}
      />
      <OrbitRing
        radius={1.64}
        tube={0.095}
        tilt={[0.5, 0.94, -0.35]}
        spin={-0.11}
        accent={MINT}
        accentStart={2.1}
        reducedMotion={reducedMotion}
      />
      <OrbitRing
        radius={2.06}
        tube={0.058}
        tilt={[-0.36, -0.66, 0.26]}
        spin={0.08}
        accent={AMBER}
        accentStart={0.15}
        reducedMotion={reducedMotion}
      />

      <FiberBundle reducedMotion={reducedMotion} />
      <DustField reducedMotion={reducedMotion} />
    </group>
  )
}

export default function SignalSceneCanvas({
  active,
  reducedMotion,
  onReady,
}: SignalSceneCanvasProps) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.15, 8.6], fov: 34, near: 0.1, far: 40 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      frameloop={reducedMotion ? 'demand' : active ? 'always' : 'never'}
      onCreated={({ gl }) => {
        gl.setClearColor('#000000', 0)
        onReady?.()
      }}
      style={{ touchAction: 'pan-y' }}
    >
      <ambientLight intensity={0.7} color="#c2d4cb" />
      <directionalLight position={[4, 5, 6]} intensity={4.6} color="#fff0d6" />
      <directionalLight position={[-5, -3, 2]} intensity={3.2} color={MINT} />
      <pointLight position={[0, 0, 1.4]} intensity={16} distance={6} color={AMBER} />
      <pointLight position={[-2.4, 2.2, 3.2]} intensity={18} distance={9} color="#e7f4ef" />

      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={4.2}
          color="#fff1dc"
          position={[4, 2.5, 4]}
          scale={[4, 5, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={3.8}
          color={MINT}
          position={[-3.5, -1, 2]}
          scale={3.8}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color={AMBER}
          position={[0, -3.5, -2]}
          scale={[5, 2, 1]}
          target={[0, 0, 0]}
        />
      </Environment>

      <SceneContent reducedMotion={reducedMotion} />
    </Canvas>
  )
}
