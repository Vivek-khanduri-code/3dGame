"use client"
import React, { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useController, useXR } from '@react-three/xr'
import * as THREE from 'three'

function VRCarControls({ onAccelerate, onBrake, onSteer, onDrift }) {
  const { isPresenting, clock } = useXR()
  const leftController = useController('left')
  const rightController = useController('right')
  
  // Virtual steering wheel
  const steeringWheelRef = useRef()
  const previousControllerPosition = useRef(new THREE.Vector3())
  const steeringAngle = useRef(0)
  
  useFrame((state, delta) => {
    if (!isPresenting) return
    
    // Right controller handling (acceleration/braking)
    if (rightController) {
      const gamepad = rightController.inputSource?.gamepad
      
      if (gamepad) {
        // Trigger for acceleration (0-1)
        const triggerValue = gamepad.buttons[0]?.value || 0
        if (triggerValue > 0.1) {
          onAccelerate(triggerValue)
        }
        
        // Grip for braking (-1 to 0)
        const gripValue = gamepad.buttons[1]?.value || 0
        if (gripValue > 0.1) {
          onBrake(gripValue)
        }
        
        // Thumbstick for additional controls
        if (gamepad.axes) {
          const thumbstickY = gamepad.axes[3] || 0
          // Use thumbstick up/down for gear simulation
          if (Math.abs(thumbstickY) > 0.8) {
            // Simulate gear shifting feedback
          }
        }
      }
    }
    
    // Left controller handling (steering)
    if (leftController) {
      const gamepad = leftController.inputSource?.gamepad
      
      if (gamepad) {
        // Primary thumbstick for steering
        if (gamepad.axes && gamepad.axes.length >= 2) {
          const stickX = gamepad.axes[2] || gamepad.axes[0]
          if (Math.abs(stickX) > 0.05) {
            onSteer(stickX)
            steeringAngle.current = stickX * Math.PI / 6 // Max 30 degrees
          } else {
            onSteer(0)
            steeringAngle.current *= 0.9 // Return to center
          }
        }
        
        // Face buttons for drift
        const buttonA = gamepad.buttons[4]?.pressed // A button
        const buttonX = gamepad.buttons[5]?.pressed // X button
        
        if (buttonA) {
          onDrift('left')
        }
        if (buttonX) {
          onDrift('right')
        }
        
        // Squeeze for handbrake
        const squeeze = gamepad.buttons[1]?.value || 0
        if (squeeze > 0.5) {
          onBrake(squeeze * 0.5) // Half brake for handbrake
        }
      }
      
      // Physical steering wheel interaction
      if (leftController.controller) {
        const controllerPosition = leftController.controller.position
        
        // Calculate steering based on controller movement
        const deltaX = controllerPosition.x - previousControllerPosition.current.x
        if (Math.abs(deltaX) > 0.01) {
          const steerInput = THREE.MathUtils.clamp(deltaX * 10, -1, 1)
          onSteer(steerInput)
        }
        
        previousControllerPosition.current.copy(controllerPosition)
      }
    }
    
    // Update virtual steering wheel rotation
    if (steeringWheelRef.current) {
      steeringWheelRef.current.rotation.z = -steeringAngle.current
    }
  })
  
  // Don't render in non-VR mode
  if (!isPresenting) return null
  
  return (
    <group>
      {/* Virtual Steering Wheel */}
      <group position={[0, 1.2, 2]}>
        <mesh ref={steeringWheelRef}>
          <torusGeometry args={[0.25, 0.02, 8, 32]} />
          <meshStandardMaterial color="#1a1a1a" metalness={0.8} roughness={0.2} />
        </mesh>
        
        {/* Steering wheel spokes */}
        <mesh rotation={[0, 0, 0]}>
          <boxGeometry args={[0.4, 0.02, 0.02]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
        <mesh rotation={[0, 0, Math.PI/2]}>
          <boxGeometry args={[0.4, 0.02, 0.02]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
        
        {/* Center hub */}
        <mesh>
          <cylinderGeometry args={[0.04, 0.04, 0.03]} />
          <meshStandardMaterial color="#dc2626" metalness={0.9} roughness={0.1} />
        </mesh>
      </group>
      
      {/* Virtual Dashboard */}
      <group position={[0, 0.9, 1.8]}>
        <mesh rotation={[-0.2, 0, 0]}>
          <boxGeometry args={[0.8, 0.2, 0.05]} />
          <meshStandardMaterial color="#111" />
        </mesh>
        
        {/* Speed indicator lights */}
        <mesh position={[-0.2, 0, 0.03]} rotation={[-0.2, 0, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.02]} />
          <meshStandardMaterial 
            color="#00ff00" 
            emissive="#00ff00" 
            emissiveIntensity={0.5} 
          />
        </mesh>
        <mesh position={[0, 0, 0.03]} rotation={[-0.2, 0, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.02]} />
          <meshStandardMaterial 
            color="#ffff00" 
            emissive="#ffff00" 
            emissiveIntensity={0.3} 
          />
        </mesh>
        <mesh position={[0.2, 0, 0.03]} rotation={[-0.2, 0, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.02]} />
          <meshStandardMaterial 
            color="#ff0000" 
            emissive="#ff0000" 
            emissiveIntensity={0.2} 
          />
        </mesh>
      </group>
      
      {/* MODERN HATCHBACK CAR VR INSTRUCTIONS PANEL */}
      <group position={[-3, 2, 1]} rotation={[0, 0.5, 0]}>
        {/* Main Instructions Panel - Made taller for AR/VR content */}
        <mesh>
          <boxGeometry args={[2.8, 3.2, 0.05]} />
          <meshStandardMaterial 
            color="#001122" 
            transparent 
            opacity={0.95}
            emissive="#0066cc"
            emissiveIntensity={0.15}
          />
        </mesh>
        
        {/* Panel Border */}
        <mesh position={[0, 0, 0.026]}>
          <boxGeometry args={[2.9, 3.3, 0.02]} />
          <meshStandardMaterial 
            color="#dc2626" 
            emissive="#dc2626"
            emissiveIntensity={0.5}
          />
        </mesh>
        
        {/* Car Title Bar */}
        <mesh position={[0, 1.5, 0.03]}>
          <boxGeometry args={[2.4, 0.25, 0.01]} />
          <meshStandardMaterial 
            color="#dc2626" 
            emissive="#dc2626"
            emissiveIntensity={0.8}
          />
        </mesh>
        
        {/* Car Model Badge */}
        <mesh position={[0, 1.35, 0.035]}>
          <boxGeometry args={[2.2, 0.15, 0.005]} />
          <meshStandardMaterial 
            color="#ffffff" 
            emissive="#ffffff"
            emissiveIntensity={0.9}
          />
        </mesh>
        
        {/* AR/VR MODE SECTION - New Addition */}
        <group position={[0, 1.1, 0.03]}>
          {/* AR/VR Mode Title */}
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[2.2, 0.12, 0.01]} />
            <meshStandardMaterial 
              color="#00ff00" 
              emissive="#00ff00"
              emissiveIntensity={0.7}
            />
          </mesh>
          
          {/* AR Mode Instructions */}
          <mesh position={[-0.8, -0.15, 0]}>
            <boxGeometry args={[1.0, 0.08, 0.01]} />
            <meshStandardMaterial 
              color="#ffff00" 
              emissive="#ffff00"
              emissiveIntensity={0.5}
            />
          </mesh>
          
          <mesh position={[-0.8, -0.25, 0]}>
            <boxGeometry args={[1.0, 0.08, 0.01]} />
            <meshStandardMaterial 
              color="#ffff00" 
              emissive="#ffff00"
              emissiveIntensity={0.5}
            />
          </mesh>
          
          <mesh position={[-0.8, -0.35, 0]}>
            <boxGeometry args={[1.0, 0.08, 0.01]} />
            <meshStandardMaterial 
              color="#ffff00" 
              emissive="#ffff00"
              emissiveIntensity={0.5}
            />
          </mesh>
          
          {/* VR Mode Instructions */}
          <mesh position={[0.8, -0.15, 0]}>
            <boxGeometry args={[1.0, 0.08, 0.01]} />
            <meshStandardMaterial 
              color="#ff00ff" 
              emissive="#ff00ff"
              emissiveIntensity={0.5}
            />
          </mesh>
          
          <mesh position={[0.8, -0.25, 0]}>
            <boxGeometry args={[1.0, 0.08, 0.01]} />
            <meshStandardMaterial 
              color="#ff00ff" 
              emissive="#ff00ff"
              emissiveIntensity={0.5}
            />
          </mesh>
          
          <mesh position={[0.8, -0.35, 0]}>
            <boxGeometry args={[1.0, 0.08, 0.01]} />
            <meshStandardMaterial 
              color="#ff00ff" 
              emissive="#ff00ff"
              emissiveIntensity={0.5}
            />
          </mesh>
          
          {/* AR/VR Mode Icons */}
          <mesh position={[-0.8, 0.1, 0.01]}>
            <boxGeometry args={[0.15, 0.15, 0.02]} />
            <meshStandardMaterial 
              color="#ffff00" 
              emissive="#ffff00"
              emissiveIntensity={0.8}
            />
          </mesh>
          
          <mesh position={[0.8, 0.1, 0.01]}>
            <boxGeometry args={[0.15, 0.15, 0.02]} />
            <meshStandardMaterial 
              color="#ff00ff" 
              emissive="#ff00ff"
              emissiveIntensity={0.8}
            />
          </mesh>
          
          {/* Mode Activation Instructions */}
          <mesh position={[0, -0.5, 0]}>
            <boxGeometry args={[2.2, 0.08, 0.01]} />
            <meshStandardMaterial 
              color="#00ffff" 
              emissive="#00ffff"
              emissiveIntensity={0.4}
            />
          </mesh>
          
          <mesh position={[0, -0.6, 0]}>
            <boxGeometry args={[2.2, 0.08, 0.01]} />
            <meshStandardMaterial 
              color="#00ffff" 
              emissive="#00ffff"
              emissiveIntensity={0.4}
            />
          </mesh>
        </group>
        
        {/* Left Controller Section - Enhanced for Car - Moved down */}
        <group position={[-1.0, 0.0, 0.03]}>
          {/* Left Controller Icon */}
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[0.35, 0.7, 0.06]} />
            <meshStandardMaterial 
              color="#00ff00" 
              emissive="#00ff00"
              emissiveIntensity={0.4}
            />
          </mesh>
          
          {/* Steering Wheel Icon */}
          <mesh position={[0, 0.6, 0.04]}>
            <torusGeometry args={[0.08, 0.02, 6, 12]} />
            <meshStandardMaterial 
              color="#ffff00" 
              emissive="#ffff00"
              emissiveIntensity={0.6}
            />
          </mesh>
          
          {/* Left Controller Instructions */}
          <mesh position={[0, 0.25, 0]}>
            <boxGeometry args={[0.9, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ccffcc" 
              emissive="#ccffcc"
              emissiveIntensity={0.3}
            />
          </mesh>
          
          <mesh position={[0, 0.15, 0]}>
            <boxGeometry args={[0.9, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ccffcc" 
              emissive="#ccffcc"
              emissiveIntensity={0.3}
            />
          </mesh>
          
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[0.9, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ccffcc" 
              emissive="#ccffcc"
              emissiveIntensity={0.3}
            />
          </mesh>
          
          <mesh position={[0, -0.05, 0]}>
            <boxGeometry args={[0.9, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ccffcc" 
              emissive="#ccffcc"
              emissiveIntensity={0.3}
            />
          </mesh>
          
          <mesh position={[0, -0.15, 0]}>
            <boxGeometry args={[0.9, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ccffcc" 
              emissive="#ccffcc"
              emissiveIntensity={0.3}
            />
          </mesh>
        </group>
        
        {/* Right Controller Section - Enhanced for Car - Moved down */}
        <group position={[1.0, 0.0, 0.03]}>
          {/* Right Controller Icon */}
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[0.35, 0.7, 0.06]} />
            <meshStandardMaterial 
              color="#ff0000" 
              emissive="#ff0000"
              emissiveIntensity={0.4}
            />
          </mesh>
          
          {/* Throttle/Brake Icon */}
          <mesh position={[0, 0.6, 0.04]}>
            <boxGeometry args={[0.12, 0.04, 0.02]} />
            <meshStandardMaterial 
              color="#ffff00" 
              emissive="#ffff00"
              emissiveIntensity={0.6}
            />
          </mesh>
          
          {/* Right Controller Instructions */}
          <mesh position={[0, 0.25, 0]}>
            <boxGeometry args={[0.9, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ffcccc" 
              emissive="#ffcccc"
              emissiveIntensity={0.3}
            />
          </mesh>
          
          <mesh position={[0, 0.15, 0]}>
            <boxGeometry args={[0.9, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ffcccc" 
              emissive="#ffcccc"
              emissiveIntensity={0.3}
            />
          </mesh>
          
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[0.9, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ffcccc" 
              emissive="#ffcccc"
              emissiveIntensity={0.3}
            />
          </mesh>
          
          <mesh position={[0, -0.05, 0]}>
            <boxGeometry args={[0.9, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ffcccc" 
              emissive="#ffcccc"
              emissiveIntensity={0.3}
            />
          </mesh>
        </group>
        
        {/* Car Features Section - Moved down */}
        <group position={[0, -0.8, 0.03]}>
          <mesh position={[0, 0.2, 0]}>
            <boxGeometry args={[2.4, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ffffcc" 
              emissive="#ffffcc"
              emissiveIntensity={0.4}
            />
          </mesh>
          
          <mesh position={[0, 0.1, 0]}>
            <boxGeometry args={[2.4, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ffffcc" 
              emissive="#ffffcc"
              emissiveIntensity={0.4}
            />
          </mesh>
          
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[2.4, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ffffcc" 
              emissive="#ffffcc"
              emissiveIntensity={0.4}
            />
          </mesh>
          
          <mesh position={[0, -0.1, 0]}>
            <boxGeometry args={[2.4, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ffffcc" 
              emissive="#ffffcc"
              emissiveIntensity={0.4}
            />
          </mesh>
          
          <mesh position={[0, -0.2, 0]}>
            <boxGeometry args={[2.4, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ffffcc" 
              emissive="#ffffcc"
              emissiveIntensity={0.4}
            />
          </mesh>
        </group>
        
        {/* Car Physics Info Section - Moved down */}
        <group position={[0, -1.3, 0.03]}>
          <mesh position={[0, 0.15, 0]}>
            <boxGeometry args={[2.4, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ffccff" 
              emissive="#ffccff"
              emissiveIntensity={0.3}
            />
          </mesh>
          
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[2.4, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ffccff" 
              emissive="#ffccff"
              emissiveIntensity={0.3}
            />
          </mesh>
          
          <mesh position={[0, -0.05, 0]}>
            <boxGeometry args={[2.4, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ffccff" 
              emissive="#ffccff"
              emissiveIntensity={0.3}
            />
          </mesh>
          
          <mesh position={[0, -0.15, 0]}>
            <boxGeometry args={[2.4, 0.05, 0.01]} />
            <meshStandardMaterial 
              color="#ffccff" 
              emissive="#ffccff"
              emissiveIntensity={0.3}
            />
          </mesh>
        </group>
      </group>
      
      {/* CAR SPECIFICATIONS PANEL */}
      <group position={[3, 1.8, 0.5]} rotation={[0, -0.3, 0]}>
        <mesh>
          <boxGeometry args={[2.2, 2.0, 0.04]} />
          <meshStandardMaterial 
            color="#001122" 
            transparent 
            opacity={0.9}
            emissive="#004488"
            emissiveIntensity={0.2}
          />
        </mesh>
        
        {/* Car Spec Title */}
        <mesh position={[0, 0.9, 0.021]}>
          <boxGeometry args={[2.0, 0.15, 0.01]} />
          <meshStandardMaterial 
            color="#dc2626" 
            emissive="#dc2626"
            emissiveIntensity={0.7}
          />
        </mesh>
        
        {/* Car specifications */}
        <mesh position={[0, 0.65, 0.021]}>
          <boxGeometry args={[1.8, 0.08, 0.01]} />
          <meshStandardMaterial 
            color="#88ccff" 
            emissive="#88ccff"
            emissiveIntensity={0.5}
          />
        </mesh>
        
        <mesh position={[0, 0.5, 0.021]}>
          <boxGeometry args={[1.8, 0.08, 0.01]} />
          <meshStandardMaterial 
            color="#88ccff" 
            emissive="#88ccff"
            emissiveIntensity={0.4}
          />
        </mesh>
        
        <mesh position={[0, 0.35, 0.021]}>
          <boxGeometry args={[1.8, 0.08, 0.01]} />
          <meshStandardMaterial 
            color="#88ccff" 
            emissive="#88ccff"
            emissiveIntensity={0.4}
          />
        </mesh>
        
        <mesh position={[0, 0.2, 0.021]}>
          <boxGeometry args={[1.8, 0.08, 0.01]} />
          <meshStandardMaterial 
            color="#88ccff" 
            emissive="#88ccff"
            emissiveIntensity={0.4}
          />
        </mesh>
        
        <mesh position={[0, 0.05, 0.021]}>
          <boxGeometry args={[1.8, 0.08, 0.01]} />
          <meshStandardMaterial 
            color="#88ccff" 
            emissive="#88ccff"
            emissiveIntensity={0.4}
          />
        </mesh>
        
        <mesh position={[0, -0.1, 0.021]}>
          <boxGeometry args={[1.8, 0.08, 0.01]} />
          <meshStandardMaterial 
            color="#88ccff" 
            emissive="#88ccff"
            emissiveIntensity={0.4}
          />
        </mesh>
        
        <mesh position={[0, -0.25, 0.021]}>
          <boxGeometry args={[1.8, 0.08, 0.01]} />
          <meshStandardMaterial 
            color="#88ccff" 
            emissive="#88ccff"
            emissiveIntensity={0.4}
          />
        </mesh>
        
        <mesh position={[0, -0.4, 0.021]}>
          <boxGeometry args={[1.8, 0.08, 0.01]} />
          <meshStandardMaterial 
            color="#88ccff" 
            emissive="#88ccff"
            emissiveIntensity={0.4}
          />
        </mesh>
        
        <mesh position={[0, -0.55, 0.021]}>
          <boxGeometry args={[1.8, 0.08, 0.01]} />
          <meshStandardMaterial 
            color="#88ccff" 
            emissive="#88ccff"
            emissiveIntensity={0.4}
          />
        </mesh>
        
        <mesh position={[0, -0.7, 0.021]}>
          <boxGeometry args={[1.8, 0.08, 0.01]} />
          <meshStandardMaterial 
            color="#88ccff" 
            emissive="#88ccff"
            emissiveIntensity={0.4}
          />
        </mesh>
        
        <mesh position={[0, -0.85, 0.021]}>
          <boxGeometry args={[1.8, 0.08, 0.01]} />
          <meshStandardMaterial 
            color="#88ccff" 
            emissive="#88ccff"
            emissiveIntensity={0.4}
          />
        </mesh>
      </group>
      
      {/* MINIATURE CAR MODEL FOR REFERENCE */}
      <MiniCarModel position={[0, 1.5, 3.5]} scale={[0.3, 0.3, 0.3]} />
      
      {/* Haptic feedback indicators */}
      {leftController && (
        <mesh position={leftController.controller?.position || [0, 0, 0]}>
          <sphereGeometry args={[0.02]} />
          <meshStandardMaterial 
            color="#00ff00" 
            emissive="#00ff00" 
            emissiveIntensity={0.8}
            transparent
            opacity={0.6}
          />
        </mesh>
      )}
      
      {rightController && (
        <mesh position={rightController.controller?.position || [0, 0, 0]}>
          <sphereGeometry args={[0.02]} />
          <meshStandardMaterial 
            color="#ff0000" 
            emissive="#ff0000" 
            emissiveIntensity={0.8}
            transparent
            opacity={0.6}
          />
        </mesh>
      )}
    </group>
  )
}

// Separate component for the mini car model to fix the uniform error
function MiniCarModel({ position, scale }) {
  const platformRef = useRef()
  
  useFrame((state) => {
    if (platformRef.current) {
      // Safe rotation using state.clock.elapsedTime
      platformRef.current.rotation.y = state.clock.elapsedTime * 0.5
    }
  })
  
  return (
    <group position={position} scale={scale}>
      {/* Mini car body */}
      <mesh position={[0, 0.4, 0]} castShadow>
        <boxGeometry args={[1.2, 0.2, 2.8]} />
        <meshStandardMaterial 
          color="#dc2626" 
          metalness={0.6} 
          roughness={0.3}
          emissive="#dc2626"
          emissiveIntensity={0.2}
        />
      </mesh>
      
      {/* Mini cabin */}
      <mesh position={[0, 0.8, -0.1]} castShadow>
        <boxGeometry args={[1.1, 0.8, 2.0]} />
        <meshStandardMaterial 
          color="#b91c1c" 
          metalness={0.4} 
          roughness={0.4}
          emissive="#b91c1c"
          emissiveIntensity={0.1}
        />
      </mesh>
      
      {/* Mini wheels */}
      <mesh position={[-0.6, 0.2, 0.8]} rotation={[0, 0, Math.PI/2]}>
        <cylinderGeometry args={[0.2, 0.2, 0.15]} />
        <meshStandardMaterial color="#0d0d0d" />
      </mesh>
      <mesh position={[0.6, 0.2, 0.8]} rotation={[0, 0, Math.PI/2]}>
        <cylinderGeometry args={[0.2, 0.2, 0.15]} />
        <meshStandardMaterial color="#0d0d0d" />
      </mesh>
      <mesh position={[-0.6, 0.2, -0.8]} rotation={[0, 0, Math.PI/2]}>
        <cylinderGeometry args={[0.2, 0.2, 0.15]} />
        <meshStandardMaterial color="#0d0d0d" />
      </mesh>
      <mesh position={[0.6, 0.2, -0.8]} rotation={[0, 0, Math.PI/2]}>
        <cylinderGeometry args={[0.2, 0.2, 0.15]} />
        <meshStandardMaterial color="#0d0d0d" />
      </mesh>
      
      {/* Rotating platform - Fixed to prevent uniform errors */}
      <mesh ref={platformRef} position={[0, -0.1, 0]}>
        <cylinderGeometry args={[2, 2, 0.05]} />
        <meshStandardMaterial 
          color="#333333" 
          metalness={0.8} 
          roughness={0.2}
          emissive="#333333"
          emissiveIntensity={0.1}
        />
      </mesh>
    </group>
  )
}

export default VRCarControls