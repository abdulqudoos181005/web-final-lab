import { lazy, Suspense } from 'react';
import { useReducedMotion } from 'framer-motion';

const LaptopScene = lazy(() => import('./LaptopScene.jsx'));

export default function LazyLaptopScene(props) {
  const reducedMotion = useReducedMotion();
  return (
    <Suspense fallback={<div className="scene-loading"><span className="loader-dot" />Preparing 3D view</div>}>
      <LaptopScene {...props} reducedMotion={reducedMotion} />
    </Suspense>
  );
}
