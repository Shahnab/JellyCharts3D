import React, { useRef, useState, useImperativeHandle, forwardRef, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { RoundedBox, Text, MeshTransmissionMaterial, Outlines } from '@react-three/drei';
import { useSpring, animated, to } from '@react-spring/three';
import { useDrag } from '@use-gesture/react';
import * as THREE from 'three';
import { ChartDataPoint } from '../types';
import { BAR_WIDTH, MAX_BAR_HEIGHT } from '../constants';

// Handle interface for parent components to interact with this bar
export interface JellyBarHandle {
  setPhysicsState: (state: { lean: number; squash: number; distortion?: number }) => void;
  height: number;
}

interface JellyBarProps {
  data: ChartDataPoint;
  index: number;
  totalBars: number;
  maxDataValue: number;
  color: string;
  onDrag: (index: number, xOffset: number, velocity: number) => void;
}

const AnimatedRoundedBox = animated(RoundedBox);
const AnimatedGroup = animated.group;
const AnimatedMeshTransmissionMaterial = animated(MeshTransmissionMaterial);

export const JellyBar = forwardRef<JellyBarHandle, JellyBarProps>(({ data, index, totalBars, maxDataValue, color, onDrag }, ref) => {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null!);
  
  // Layout
  const spacing = 1.2;
  const xPos = (index - (totalBars - 1) / 2) * spacing;
  const targetHeight = Math.max(0.5, (data.value / maxDataValue) * MAX_BAR_HEIGHT);
  
  const { size, viewport } = useThree();
  const pixelToViewport = viewport.height / size.height;

  // Calculate darker outline color
  const outlineColor = useMemo(() => {
    return new THREE.Color(color).multiplyScalar(0.4); 
  }, [color]);

  // --- PHYSICS ENGINE ---
  // stretch: vertical drag deformation (1 = neutral)
  // lean: rotation Z (radians)
  // squash: collision compression (0 = neutral, >0 = compressed)
  const [{ stretch, lean, squash, distortion }, api] = useSpring(() => ({
    stretch: 1,
    lean: 0,
    squash: 0,
    distortion: 0.0,
    config: { mass: 1, tension: 280, friction: 24 }, // Slightly stiffer for solid feel
  }), [targetHeight]);

  const { hoverStrength } = useSpring({
    hoverStrength: hovered ? 0.4 : 0,
    config: { tension: 200, friction: 20 }
  });

  useImperativeHandle(ref, () => ({
    height: targetHeight,
    
    setPhysicsState: ({ lean: targetLean, squash: targetSquash, distortion: targetDist }) => {
      // Called by Scene when neighboring bars collide with this one
      api.start({
        lean: targetLean,
        squash: targetSquash,
        distortion: targetDist ?? (targetSquash * 2), // Distortion correlates with squash if not provided
        config: { mass: 0.5, tension: 400, friction: 25 } // Fast response for collisions
      });
    }
  }));

  // Initial Growth Animation
  React.useEffect(() => {
    api.start({ stretch: 0, immediate: true });
    api.start({
      stretch: 1,
      delay: index * 80,
      config: { mass: 1, tension: 120, friction: 14 }
    });
  }, [api, index, data.value]);

  // Drag Interaction
  const bind = useDrag(({ active, movement: [mx, my], velocity: [vx, vy], tap }) => {
    if (tap) return; 

    if (active) {
      const yMove = -my * pixelToViewport; 
      const xMove = mx * pixelToViewport;
      
      onDrag(index, xMove, vx);

      // Clamp stretch to prevent mesh inversion
      const rawStretch = 1 + (yMove / targetHeight) * 1.5;
      const safeStretch = Math.max(0.6, Math.min(2.5, rawStretch)); // No negative stretch

      // Drag Lean
      const rawLean = -xMove * 0.4;
      const safeLean = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, rawLean));

      api.start({
        stretch: safeStretch,
        lean: safeLean,
        squash: 0, // Reset squash during manual drag (dominance)
        distortion: 0.4 + Math.abs(vx) * 0.2, 
        config: { mass: 0.1, tension: 500, friction: 40 }
      });
      
      document.body.style.cursor = 'grabbing';
      
    } else {
      // Release
      onDrag(index, 0, 0);

      api.start({
        stretch: 1,
        lean: 0,
        squash: 0,
        distortion: 0.0,
        config: { mass: 1.5, tension: 200, friction: 18 } // Snappy return
      });
      
      document.body.style.cursor = 'grab';
    }
  }, { pointerEvents: true });

  // Volume Conservation & Squash Logic
  // scaleY = stretch - (squash effect)
  // scaleXZ = (1/sqrt(stretch)) + (squash effect)
  const scale = to([stretch, squash], (s, sq) => {
    const safeS = Math.max(0.1, s);
    
    // Squash effect: when sq > 0, we compress Y and expand XZ
    const squashCompression = Math.max(0, sq) * 0.4; // Cap effect intensity
    
    const sy = safeS * (1 - squashCompression);
    const sxz = (1 / Math.sqrt(safeS)) * (1 + squashCompression * 0.5);
    
    return [sxz, sy, sxz];
  });

  // Pivot Offset
  const yOffset = to([lean, stretch, squash], (r, s, sq) => {
    // Lift slightly when leaning to keep corners above ground
    // But reduce lift if squashed
    const tiltLift = Math.abs(Math.sin(r)) * (BAR_WIDTH / 2);
    return tiltLift * (1 - sq * 0.5);
  });

  return (
    <group position={[xPos, 0, 0]}>
      <AnimatedGroup
        ref={groupRef}
        rotation-z={lean}
        scale={scale as any}
        position-y={yOffset} 
      >
        <AnimatedRoundedBox
          args={[BAR_WIDTH, targetHeight, BAR_WIDTH]} 
          radius={0.2} 
          smoothness={4}
          position={[0, targetHeight / 2, 0]} 
          {...bind()}
          onPointerOver={() => {
            setHovered(true);
            document.body.style.cursor = 'grab';
          }}
          onPointerOut={() => {
            setHovered(false);
            document.body.style.cursor = 'auto';
          }}
          castShadow
          receiveShadow
        >
          <AnimatedMeshTransmissionMaterial
            backside
            samples={6} // Reduced samples to improve perf and reduce noise
            thickness={1.5} 
            roughness={0.05} 
            ior={1.15} 
            transmission={0.99} 
            chromaticAberration={0.03} 
            anisotropy={0.1}
            distortion={distortion}
            distortionScale={0.4}
            temporalDistortion={0} // Disabled: often causes visual flickering/noise
            iridescence={0.3}
            iridescenceIOR={1.1}
            color={color}
            attenuationDistance={8} 
            attenuationColor="#ffffff"
            emissive={color}
            emissiveIntensity={hoverStrength}
            toneMapped={true}
          />
          {/* Subtle darker outline for definition */}
          <Outlines thickness={0.02} color={outlineColor} transparent opacity={0.5} />
        </AnimatedRoundedBox>

        {/* Text Label - Counter-scaled to avoid distortion */}
        <animated.group 
          position={[0, targetHeight + 0.6, 0]} 
          scale={to([stretch, squash], (s, sq) => {
             const safeS = Math.max(0.1, s);
             // Approximate inverse of bar scale
             const isy = 1 / (safeS * (1 - sq * 0.4));
             const isxz = 1 / ((1 / Math.sqrt(safeS)) * (1 + sq * 0.2));
             return [isxz, isy, isxz];
          }) as any}
        >
          <Text
            fontSize={0.3}
            color="#1a1a1a"
            anchorX="center"
            anchorY="middle"
            font="https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hjp-Ek-_EeA.woff"
          >
            {data.value}
          </Text>
          <Text
            position={[0, -0.4, 0]}
            fontSize={0.2}
            color="#525252"
            anchorX="center"
            anchorY="middle"
            font="https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hjp-Ek-_EeA.woff"
          >
            {data.label}
          </Text>
        </animated.group>
      </AnimatedGroup>
      
      {/* 
          Removed manual Shadow Ring to efficiently use Scene's ContactShadows
          and prevent Z-fighting flickering at the base.
      */}
    </group>
  );
});

JellyBar.displayName = 'JellyBar';