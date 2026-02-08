import React, { useRef, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows, Grid } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { JellyBar, JellyBarHandle } from './JellyBar';
import { Dataset } from '../types';
import * as THREE from 'three';

// --- Static Scene Elements (Never Re-render) ---

const SceneSetup = React.memo(() => (
  <>
    {/* Lighting */}
    <Environment preset="city" blur={1} />
    <ambientLight intensity={0.7} />
    <spotLight
      position={[10, 20, 10]}
      angle={0.25}
      penumbra={1}
      intensity={60}
      castShadow
      shadow-bias={-0.0005} // Increased bias to reduce acne/flicker
      shadow-mapSize={[1024, 1024]}
    />
    <directionalLight 
      position={[-5, 8, 5]} 
      intensity={1.5} 
      color="#ffffff" 
      castShadow 
      shadow-bias={-0.0005}
      shadow-mapSize={[1024, 1024]} 
    />

    {/* Ground */}
    {/* Ground Group - Moved down to avoid Z-fighting with Bar bottoms */}
    <group position={[0, -2.05, 0]}>
      {/* 
         Ground Plane for receiving Real Shadows.
         Positioned at local 0 (World -2.05)
      */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0, 0]}>
        <planeGeometry args={[100, 100]} />
        <shadowMaterial transparent opacity={0.15} color="#000000" />
      </mesh>
      
      {/* Grid roughly on the floor */}
      <Grid 
        position={[0, 0.01, 0]} 
        args={[40, 40]} 
        cellColor="#cbd5e1"
        sectionColor="#94a3b8"
        fadeDistance={30} 
        cellSize={1}
        sectionSize={5}
        infiniteGrid
      />
    </group>

    {/* Post Processing */}
    <EffectComposer disableNormalPass multisampling={0}>
      <Bloom 
        luminanceThreshold={1.2} // Increased threshold to reduce whiteout flicker
        mipmapBlur 
        intensity={0.4} 
        radius={0.6} 
      />
    </EffectComposer>
  </>
));

const SceneShadows = React.memo(() => (
  <ContactShadows
    position={[0, -2.04, 0]} // Distinctly between Ground (-2.05) and Bars (-2.00)
    resolution={512} 
    scale={60}
    blur={2.5} 
    opacity={0.3}
    far={10}
    color="#737373"
    smooth={false} // Reduces jitter in calculation
    renderOrder={2} // Ensure it renders on top of the floor
  />
));

// --- Dynamic Content Component ---

interface SceneContentProps {
  currentDataset?: Dataset;
}

const SceneContent: React.FC<SceneContentProps> = ({ currentDataset }) => {
  const barRefs = useRef<(JellyBarHandle | null)[]>([]);
  
  const data = currentDataset?.data || [];
  const maxVal = data.length > 0 ? Math.max(...data.map((d) => d.value)) : 100;
  const color = currentDataset?.color || '#cccccc';
  const datasetId = currentDataset?.id || 'empty';

  // Strict Collision Logic
  const handleBarDrag = useCallback((index: number, xOffset: number, velocity: number) => {
    const SPACING = 1.2;
    const BASE_WIDTH = 0.8;
    const MAX_SQUASH_WIDTH_FACTOR = 0.6; // How much width increases per unit of squash
    
    // Helper: Calculate effective width based on squash deformation
    const getEffectiveWidth = (squash: number) => BASE_WIDTH * (1 + squash * MAX_SQUASH_WIDTH_FACTOR);

    // Clamp input lean
    const sourceLean = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, -xOffset * 0.4));
    
    if (!barRefs.current[index]) return;

    // Reset physics on release
    if (xOffset === 0 && velocity === 0) {
      barRefs.current.forEach((bar) => {
        bar?.setPhysicsState({ lean: 0, squash: 0, distortion: 0 });
      });
      return;
    }

    // Apply state to active bar
    const sourceSquash = Math.abs(sourceLean) * 0.2;
    barRefs.current[index]?.setPhysicsState({ lean: sourceLean, squash: sourceSquash });

    // --- Right Propagation (Forward) ---
    // Propagate force from Left to Right (index -> index+1)
    let prevLean = sourceLean;
    let prevSquash = sourceSquash;
    let prevIndex = index;

    for (let i = index + 1; i < barRefs.current.length; i++) {
        const currBar = barRefs.current[i];
        const prevBar = barRefs.current[prevIndex];
        
        if (!currBar || !prevBar) break;

        // Collision height: Interaction happens at the top of the shorter bar
        const h = Math.min(prevBar.height, currBar.height);
        
        // Displacement at height h (Negative lean = Right Displacement)
        // D = -h * sin(theta)
        const prevDisp = -h * Math.sin(prevLean);
        
        const prevW = getEffectiveWidth(prevSquash);
        
        // Initial guess for current bar (start with 0 squash)
        let currW = getEffectiveWidth(0);
        
        // Constraint: Right_Edge_Prev <= Left_Edge_Curr
        // Right_Edge_Prev = (prevIndex * SPACING) + prevDisp + prevW/2
        // Left_Edge_Curr  = (i * SPACING) + currDisp - currW/2
        // 
        // We know (i * SPACING) - (prevIndex * SPACING) = SPACING (since i = prevIndex + 1)
        // So relative to Prev Center:
        // prevDisp + prevW/2 <= SPACING + currDisp - currW/2
        // currDisp >= prevDisp + (prevW + currW)/2 - SPACING
        
        let minDisp = prevDisp + (prevW + currW)/2 - SPACING;
        
        let targetLean = 0;
        let targetSquash = 0;

        // If minDisp > 0, we need to move Right (negative lean)
        if (minDisp > 0.001) {
             // Calculate angle for required displacement
             // currDisp = -h * sin(theta)  =>  sin(theta) = -currDisp / h
             let sinTheta = -minDisp / h;
             
             // Clamp for physics stability
             sinTheta = Math.max(-0.95, Math.min(0.95, sinTheta));
             targetLean = Math.asin(sinTheta);
             
             // Squash Reaction: Lean causes vertical compression -> horizontal expansion
             targetSquash = Math.min(0.5, Math.abs(targetLean) * 0.4);
             
             // Feedback Loop: Recalculate with new width
             currW = getEffectiveWidth(targetSquash);
             minDisp = prevDisp + (prevW + currW)/2 - SPACING; // Recalculate required disp
             
             if (minDisp > 0.001) {
                sinTheta = -minDisp / h;
                sinTheta = Math.max(-0.95, Math.min(0.95, sinTheta));
                targetLean = Math.asin(sinTheta);
             }
        }

        currBar.setPhysicsState({ lean: targetLean, squash: targetSquash });
        
        prevLean = targetLean;
        prevSquash = targetSquash;
        prevIndex = i;
    }

    // --- Left Propagation (Backward) ---
    // Propagate force from Right to Left (index -> index-1)
    prevLean = sourceLean;
    prevSquash = sourceSquash;
    prevIndex = index;

    for (let i = index - 1; i >= 0; i--) {
        const currBar = barRefs.current[i];
        const prevBar = barRefs.current[prevIndex]; // The one pushing (to the Right)
        
        if (!currBar || !prevBar) break;

        const h = Math.min(prevBar.height, currBar.height);
        
        // Here, 'prev' is the bar at (i+1), 'curr' is at (i).
        // prev leans Left (Positive) -> pushes curr Left.
        
        // prevDisp = -h * sin(prevLean). (Positive lean => Negative Disp/Left)
        const prevDisp = -h * Math.sin(prevLean);
        const prevW = getEffectiveWidth(prevSquash);
        let currW = getEffectiveWidth(0);

        // Constraint: Right_Edge_Curr <= Left_Edge_Prev
        // Center_Curr + currDisp + currW/2 <= Center_Prev + prevDisp - prevW/2
        // currDisp <= SPACING + prevDisp - (prevW + currW)/2
        
        let maxDisp = SPACING + prevDisp - (prevW + currW)/2;
        
        let targetLean = 0;
        let targetSquash = 0;

        // If maxDisp < 0, we need to move Left (positive lean)
        if (maxDisp < -0.001) {
            // currDisp = -h * sin(theta) <= maxDisp
            // sin(theta) >= -maxDisp / h
            
            let sinTheta = -maxDisp / h;
            sinTheta = Math.max(-0.95, Math.min(0.95, sinTheta));
            targetLean = Math.asin(sinTheta);
            
            targetSquash = Math.min(0.5, Math.abs(targetLean) * 0.4);
            
            // Feedback Loop
            currW = getEffectiveWidth(targetSquash);
            maxDisp = SPACING + prevDisp - (prevW + currW)/2;
            
             if (maxDisp < -0.001) {
                sinTheta = -maxDisp / h;
                sinTheta = Math.max(-0.95, Math.min(0.95, sinTheta));
                targetLean = Math.asin(sinTheta);
             }
        }

        currBar.setPhysicsState({ lean: targetLean, squash: targetSquash });
        prevLean = targetLean;
        prevSquash = targetSquash;
        prevIndex = i;
    }

  }, []);

  return (
    <group position={[0, -2, 0]}>
      {data.map((item, index) => (
        <JellyBar
          key={`${datasetId}-${item.id}`}
          ref={(el) => { barRefs.current[index] = el; }}
          data={item}
          index={index}
          totalBars={data.length}
          maxDataValue={maxVal}
          color={color}
          onDrag={handleBarDrag}
        />
      ))}
    </group>
  );
};

// --- Main Export ---

interface SceneProps {
  currentDataset?: Dataset;
  isRotationLocked: boolean;
}

export const Scene: React.FC<SceneProps> = ({ currentDataset, isRotationLocked }) => {
  return (
    <Canvas
      shadows
      camera={{ position: [0, 6, 16], fov: 45 }}
      dpr={[1, 2]}
      gl={{ 
        antialias: true, 
        toneMapping: THREE.ACESFilmicToneMapping, 
        toneMappingExposure: 1.0,
        preserveDrawingBuffer: true
      }}
    >
      <color attach="background" args={['#f5f5f7']} />
      
      <SceneSetup />
      <SceneShadows />
      <SceneContent currentDataset={currentDataset} />

      <OrbitControls
        enablePan={true}
        enableZoom={true}
        enableRotate={!isRotationLocked}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 2.1}
        minDistance={5}
        maxDistance={40}
        dampingFactor={0.05}
      />
    </Canvas>
  );
};