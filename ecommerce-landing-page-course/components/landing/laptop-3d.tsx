"use client"

import React, { useRef, Suspense } from "react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { Canvas, useFrame } from "@react-three/fiber"
import { useGLTF, OrbitControls } from "@react-three/drei"
import type { Group } from "three"

const MODEL_URL = "/models/macbook.glb"

function MacBookModel() {
  const group = useRef<Group>(null)
  const { scene } = useGLTF(MODEL_URL)

  useFrame((_, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * 0.15
    }
  })

  return (
    <group ref={group} dispose={null}>
      <primitive object={scene} scale={3} position={[0, -0.5, 0]} />
    </group>
  )
}

function Laptop3DScene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 4], fov: 50 }}
      gl={{ alpha: true, antialias: true }}
      className="bg-transparent w-full h-full"
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 5, 5]} intensity={1} />
      <directionalLight position={[-5, -5, 5]} intensity={0.5} />
      <pointLight position={[0, 3, 2]} intensity={0.8} />
      <Suspense fallback={null}>
        <MacBookModel />
      </Suspense>
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI / 3}
        maxPolarAngle={Math.PI / 1.5}
        autoRotate
        autoRotateSpeed={0.5}
      />
    </Canvas>
  )
}

function LaptopImageFallback({ alt }: { alt: string }) {
  return (
    <div className="relative w-full h-full min-h-[400px]">
      <Image
        src="/images/macbook-hero.jpg"
        alt={alt}
        fill
        className="object-contain"
        priority
      />
    </div>
  )
}

export function Laptop3D() {
  const t = useTranslations("hero")
  return (
    <ErrorBoundary
      fallback={
        <div className="absolute inset-0 w-full h-full">
          <LaptopImageFallback alt={t("modelAlt")} />
        </div>
      }
    >
      <div className="absolute inset-0 w-full h-full">
        <div className="w-full h-full relative">
          <Laptop3DScene />
        </div>
        <a
          href="https://sketchfab.com/3d-models/macbook-3d-model-2b6b3acd0bef43f4bad4e8aa68ba77ef"
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-2 right-2 text-[10px] text-muted-foreground hover:text-foreground transition-colors z-20"
        >
          {t("modelAttribution")}
        </a>
      </div>
    </ErrorBoundary>
  )
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}
