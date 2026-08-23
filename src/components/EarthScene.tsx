import { useRef, useMemo, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars, OrbitControls, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import EarthFallback from './EarthFallback';

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

function AtmosphereGlow() {
  return (
    <mesh>
      <sphereGeometry args={[2.3, 32, 32]} />
      <meshPhongMaterial
        color="#4c1d95"
        transparent
        opacity={0.15}
        side={THREE.BackSide}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

function Earth() {
  const earthRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);

  // Load photorealistic textures from mrdoob's three.js examples repository
  const [colorMap, normalMap, specularMap, cloudsMap] = useTexture([
    'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_atmos_2048.jpg',
    'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_normal_2048.jpg',
    'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_specular_2048.jpg',
    'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_clouds_1024.png'
  ]);

  useFrame((_, delta) => {
    if (earthRef.current) earthRef.current.rotation.y += delta * 0.05;
    if (cloudsRef.current) cloudsRef.current.rotation.y += delta * 0.07;
  });

  return (
    <>
      <directionalLight position={[5, 3, 5]} intensity={2.5} color="#fff" />
      <ambientLight intensity={0.05} color="#fff" />
      <pointLight position={[-10, -5, -10]} intensity={0.5} color="#4c1d95" />

      <mesh ref={earthRef} rotation-z={0.2}>
        <sphereGeometry args={[2, 64, 64]} />
        <meshPhongMaterial
          map={colorMap}
          normalMap={normalMap}
          specularMap={specularMap}
          shininess={15}
        />
      </mesh>

      <mesh ref={cloudsRef} rotation-z={0.2}>
        <sphereGeometry args={[2.02, 64, 64]} />
        <meshPhongMaterial
          map={cloudsMap}
          transparent
          opacity={0.8}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      <AtmosphereGlow />
    </>
  );
}

interface Props {
  weatherCondition?: string;
}

export default function EarthScene({ weatherCondition }: Props) {
  void weatherCondition;

  const webglOk = useMemo(() => isWebGLAvailable(), []);

  if (!webglOk) {
    return <EarthFallback />;
  }

  return (
    <Canvas
      camera={{ position: [0, 0, 6], fov: 45 }}
      gl={{ antialias: true, alpha: true }}
      style={{ background: 'transparent' }}
    >
      <Stars radius={300} depth={60} count={15000} factor={3} fade speed={0.5} />
      <Suspense fallback={null}>
        <Earth />
      </Suspense>
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate={false}
        maxPolarAngle={Math.PI * 0.8}
        minPolarAngle={Math.PI * 0.2}
        rotateSpeed={0.3}
      />
    </Canvas>
  );
}
