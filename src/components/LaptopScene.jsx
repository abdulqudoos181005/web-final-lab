import { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, RoundedBox, Stars, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

function ProceduralLaptop({ color = '#b7c5bd', autoRotate = false, story = false, storyProgress = 0, reducedMotion = false }) {
  const root = useRef();
  const screen = useRef();
  const target = useRef(new THREE.Vector2());
  const dots = useMemo(() => {
    const data = new Float32Array(420);
    for (let index = 0; index < data.length; index += 3) {
      data[index] = (Math.random() - 0.5) * 11;
      data[index + 1] = (Math.random() - 0.5) * 7;
      data[index + 2] = (Math.random() - 0.5) * 7;
    }
    return data;
  }, []);

  useFrame(({ pointer, clock }) => {
    if (!root.current) return;
    if (reducedMotion) {
      root.current.rotation.set(0.05, -0.32, 0);
      if (screen.current) screen.current.rotation.x = 0.08;
      return;
    }
    target.current.set(pointer.x * 0.2, pointer.y * 0.13);
    const storyRotation = story ? storyProgress * Math.PI * 2 : 0;
    root.current.rotation.y += ((target.current.x + storyRotation + (autoRotate ? clock.elapsedTime * 0.12 : 0)) - root.current.rotation.y) * 0.035;
    root.current.rotation.x += ((-target.current.y + (story ? storyProgress * 0.18 : 0)) - root.current.rotation.x) * 0.035;
    if (screen.current) {
      const openAmount = story ? 0.08 + storyProgress * 0.55 : 0.08;
      screen.current.rotation.x += (openAmount - screen.current.rotation.x) * 0.035;
    }
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[4, 6, 5]} intensity={2} color="#e2ffe0" />
      <pointLight position={[-3, 1, 2]} intensity={4} color="#9bff6b" distance={8} />
      <Environment resolution={64}>
        <Lightformer intensity={1.1} rotation-x={Math.PI / 2} position={[0, 4, -4]} scale={[9, 9, 1]} />
        <Lightformer form="ring" color="#baff70" intensity={0.65} position={[-4, 1, 2]} scale={4} />
      </Environment>
      <points positions={dots}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={dots.length / 3} array={dots} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial color="#c6ff6b" size={0.018} transparent opacity={0.55} sizeAttenuation />
      </points>
      <group ref={root} position={[0, -0.25, 0]} rotation={[0.05, -0.32, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.8, 0.14, 1.8]} />
          <meshStandardMaterial color="#909b96" metalness={0.82} roughness={0.24} />
        </mesh>
        <mesh position={[0, 0.078, -0.48]}>
          <boxGeometry args={[2.55, 0.012, 0.44]} />
          <meshStandardMaterial color="#35403a" metalness={0.25} roughness={0.42} />
        </mesh>
        {Array.from({ length: 5 }, (_, row) => Array.from({ length: 13 }, (_, col) => (
          <mesh key={`${row}-${col}`} position={[-1.12 + col * 0.187, 0.09, -0.39 + row * 0.105]}>
            <boxGeometry args={[0.145, 0.018, 0.068]} />
            <meshStandardMaterial color="#242b27" roughness={0.7} />
          </mesh>
        )))}
        <mesh position={[0, 0.09, 0.45]}>
          <boxGeometry args={[0.72, 0.012, 0.31]} />
          <meshStandardMaterial color="#a6b0aa" metalness={0.35} roughness={0.35} />
        </mesh>
        <group ref={screen} position={[0, 0.08, -0.88]}>
          <RoundedBox args={[2.8, 1.9, 0.12]} radius={0.075} smoothness={3} position={[0, 0.96, 0]} castShadow>
            <meshStandardMaterial color={color} metalness={0.68} roughness={0.24} />
          </RoundedBox>
          <mesh position={[0, 0.96, 0.066]}>
            <planeGeometry args={[2.58, 1.67]} />
            <meshBasicMaterial color="#07120c" />
          </mesh>
          <mesh position={[0, 0.96, 0.069]}>
            <planeGeometry args={[1.18, 0.82]} />
            <meshBasicMaterial color="#baff70" transparent opacity={0.045} />
          </mesh>
          <mesh position={[0, 0.18, 0.066]}>
            <sphereGeometry args={[0.025, 12, 12]} />
            <meshBasicMaterial color="#c6ff6b" />
          </mesh>
        </group>
      </group>
      {autoRotate && <OrbitControls enablePan={false} minDistance={4} maxDistance={8} autoRotate={!reducedMotion} autoRotateSpeed={0.65} />}
      <Stars radius={18} depth={20} count={140} factor={1.2} saturation={0} fade speed={reducedMotion ? 0 : 0.4} />
    </>
  );
}

function GLBLaptop({ url, color }) {
  const { scene } = useGLTF(url);
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.material = Array.isArray(node.material)
        ? node.material.map((material) => material.clone())
        : node.material.clone();
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      materials.forEach((material) => { if (material.color) material.color.set(color || '#b7c5bd'); });
    });
    return clone;
  }, [scene, color]);
  return <primitive object={model} scale={1.6} position={[0, -0.75, 0]} />;
}

function CameraPreset({ viewIndex }) {
  const { camera } = useThree();
  const positions = [[3.4, 2.4, 4.8], [-4.6, 1.65, 3.5], [0.2, 4.9, 3.3]];
  useEffect(() => {
    camera.position.set(...(positions[viewIndex] || positions[0]));
    camera.lookAt(0, 0, 0);
  }, [camera, viewIndex]);
  return null;
}

class ModelErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

export default function LaptopScene({ className = '', color, autoRotate = false, story = false, storyProgress = 0, controls = false, modelUrl = '', viewIndex = 0, reducedMotion = false }) {
  return (
    <div className={`laptop-scene ${className}`}>
      <Canvas camera={{ position: [3.4, 2.4, 4.8], fov: 34 }} dpr={[1, 1.7]} frameloop={reducedMotion ? 'demand' : 'always'} gl={{ antialias: true, alpha: true }}>
        <Suspense fallback={null}>
          <CameraPreset viewIndex={viewIndex} />
          {modelUrl
            ? <ModelErrorBoundary key={modelUrl} fallback={<ProceduralLaptop color={color} autoRotate={autoRotate} story={story} storyProgress={storyProgress} reducedMotion={reducedMotion} />}><Suspense fallback={<ProceduralLaptop color={color} autoRotate={autoRotate} story={story} storyProgress={storyProgress} reducedMotion={reducedMotion} />}><GLBLaptop url={modelUrl} color={color} /></Suspense></ModelErrorBoundary>
            : <ProceduralLaptop color={color} autoRotate={autoRotate} story={story} storyProgress={storyProgress} reducedMotion={reducedMotion} />}
          {controls && <OrbitControls enablePan={false} minDistance={3.5} maxDistance={7} autoRotate={!reducedMotion} autoRotateSpeed={0.7} />}
        </Suspense>
      </Canvas>
    </div>
  );
}
