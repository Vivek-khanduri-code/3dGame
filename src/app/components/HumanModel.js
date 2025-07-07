"use client"
import React, { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

function HumanModel({ position = [0, 0, 0], ...props }) {
  const humanRef = useRef()
  const walkPathRef = useRef(0)
  const walkSpeedRef = useRef(0.003) // Reduced from 0.008 to 0.003 for much slower walking
  
  // Body part references for animation
  const leftLegRef = useRef()
  const rightLegRef = useRef()
  const leftArmRef = useRef()
  const rightArmRef = useRef()
  const bodyRef = useRef()
  const headRef = useRef()
  
  // Walking animation state
  const walkCycleRef = useRef(0)
  const isWalkingRef = useRef(true)

  // Define walking path waypoints - Following the actual road network
  const walkingPath = [
    // Start at main intersection
    [0, 0, 0],     // Main intersection center
    [0, 0, 5],     // Walk towards monument on road
    [0, 0, 8],     // Near monument (staying on road)
    [0, 0, 5],     // Return from monument
    [0, 0, 0],     // Back to center intersection
    
    // Walk east on main boulevard
    [5, 0, 0],     // East on main road
    [10, 0, 0],    // Continue east
    [15, 0, 0],    // Further east
    [20, 0, 0],    // Approaching villa area
    [25, 0, 0],    // Near villa road junction
    
    // Take villa road north
    [25, 0, 5],    // Turn north on villa road
    [25, 0, 10],   // Continue on villa road
    [25, 0, 15],   // Near Villa 1 entrance
    
    // Return south on villa road
    [25, 0, 10],   // Return south
    [25, 0, 5],    // Continue south
    [25, 0, 0],    // Back to main boulevard
    
    // Continue west on main boulevard
    [20, 0, 0],    // West on main road
    [15, 0, 0],    // Continue west
    [10, 0, 0],    // Further west
    [5, 0, 0],     // Continue west
    [0, 0, 0],     // Back to center intersection
    
    // Walk west on main boulevard
    [-5, 0, 0],    // West from center
    [-10, 0, 0],   // Continue west
    [-15, 0, 0],   // Further west
    [-20, 0, 0],   // Continue west
    [-25, 0, 0],   // Near villa area
    
    // Take villa road north
    [-25, 0, 5],   // Turn north
    [-25, 0, 10],  // Continue north
    [-25, 0, 15],  // Continue north
    [-25, 0, 20],  // Near Villa 4 area
    
    // Return south
    [-25, 0, 15],  // Return south
    [-25, 0, 10],  // Continue south
    [-25, 0, 5],   // Continue south
    [-25, 0, 0],   // Back to main boulevard
    
    // Return to center
    [-20, 0, 0],   // East on main road
    [-15, 0, 0],   // Continue east
    [-10, 0, 0],   // Continue east
    [-5, 0, 0],    // Continue east
    [0, 0, 0],     // Back to center intersection
    
    // Walk south on main boulevard
    [0, 0, -5],    // South from center
    [0, 0, -10],   // Continue south
    [0, 0, -15],   // Continue south
    [0, 0, -20],   // Continue south
    [0, 0, -25],   // Far south
    
    // Take villa road east
    [5, 0, -25],   // Turn east
    [10, 0, -25],  // Continue east
    [15, 0, -25],  // Near Villa 3 area
    
    // Return west
    [10, 0, -25],  // Return west
    [5, 0, -25],   // Continue west
    [0, 0, -25],   // Back to main road
    
    // Return north to center
    [0, 0, -20],   // North
    [0, 0, -15],   // Continue north
    [0, 0, -10],   // Continue north
    [0, 0, -5],    // Continue north
    [0, 0, 0]      // Complete circuit at intersection
  ]

  useFrame((state, delta) => {
    if (!humanRef.current) return

    // Update walking path progress - slower movement
    walkPathRef.current += walkSpeedRef.current
    if (walkPathRef.current >= walkingPath.length) {
      walkPathRef.current = 0
    }

    // Calculate current position on path
    const currentIndex = Math.floor(walkPathRef.current)
    const nextIndex = (currentIndex + 1) % walkingPath.length
    const t = walkPathRef.current - currentIndex

    const currentWaypoint = walkingPath[currentIndex]
    const nextWaypoint = walkingPath[nextIndex]

    // Interpolate between waypoints
    const newX = THREE.MathUtils.lerp(currentWaypoint[0], nextWaypoint[0], t)
    const newZ = THREE.MathUtils.lerp(currentWaypoint[2], nextWaypoint[2], t)

    humanRef.current.position.x = newX
    humanRef.current.position.z = newZ

    // Calculate walking direction for rotation
    const direction = new THREE.Vector3(
      nextWaypoint[0] - currentWaypoint[0],
      0,
      nextWaypoint[2] - currentWaypoint[2]
    ).normalize()

    if (direction.length() > 0) {
      const targetRotation = Math.atan2(direction.x, direction.z)
      humanRef.current.rotation.y = THREE.MathUtils.lerp(
        humanRef.current.rotation.y,
        targetRotation,
        0.1
      )
    }

    // Walking animation cycle - even slower animation speed
    if (isWalkingRef.current) {
      walkCycleRef.current += delta * 2 // Reduced from 4 to 2 for much slower leg/arm movement

      // Animate legs - very gentle walking motion
      if (leftLegRef.current && rightLegRef.current) {
        leftLegRef.current.rotation.x = Math.sin(walkCycleRef.current) * 0.2 // Reduced from 0.3 to 0.2
        rightLegRef.current.rotation.x = Math.sin(walkCycleRef.current + Math.PI) * 0.2
      }

      // Animate arms - very subtle arm swing
      if (leftArmRef.current && rightArmRef.current) {
        leftArmRef.current.rotation.x = Math.sin(walkCycleRef.current + Math.PI) * 0.15 // Reduced from 0.2 to 0.15
        rightArmRef.current.rotation.x = Math.sin(walkCycleRef.current) * 0.15
      }

      // Very subtle body bob
      if (bodyRef.current) {
        bodyRef.current.position.y = Math.sin(walkCycleRef.current * 2) * 0.02 // Reduced from 0.03 to 0.02
      }

      // Very subtle head movement
      if (headRef.current) {
        headRef.current.rotation.x = Math.sin(walkCycleRef.current * 0.5) * 0.02 // Reduced from 0.03 to 0.02
        headRef.current.rotation.y = Math.sin(walkCycleRef.current * 0.3) * 0.03 // Reduced from 0.05 to 0.03
      }
    }
  })

  return (
    <group ref={humanRef} position={position} {...props}>
      {/* Human Body */}
      <group ref={bodyRef} position={[0, 1, 0]}>
        {/* Torso */}
        <mesh position={[0, 0.5, 0]} castShadow>
          <boxGeometry args={[0.6, 1.0, 0.3]} />
          <meshStandardMaterial color="#4a90e2" roughness={0.7} />
        </mesh>

        {/* Head */}
        <group ref={headRef} position={[0, 1.2, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.25]} />
            <meshStandardMaterial color="#fdbcb4" roughness={0.6} />
          </mesh>
          
          {/* Eyes */}
          <mesh position={[-0.1, 0.05, 0.2]} castShadow>
            <sphereGeometry args={[0.03]} />
            <meshStandardMaterial color="#000000" />
          </mesh>
          <mesh position={[0.1, 0.05, 0.2]} castShadow>
            <sphereGeometry args={[0.03]} />
            <meshStandardMaterial color="#000000" />
          </mesh>

          {/* Hair */}
          <mesh position={[0, 0.15, 0]} castShadow>
            <sphereGeometry args={[0.28, 8, 6]} />
            <meshStandardMaterial color="#8B4513" roughness={0.8} />
          </mesh>
        </group>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.4, 0.3, 0]}>
          {/* Upper arm */}
          <mesh position={[0, -0.2, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.08, 0.4]} />
            <meshStandardMaterial color="#fdbcb4" roughness={0.6} />
          </mesh>
          
          {/* Forearm */}
          <mesh position={[0, -0.5, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 0.3]} />
            <meshStandardMaterial color="#fdbcb4" roughness={0.6} />
          </mesh>
          
          {/* Hand */}
          <mesh position={[0, -0.7, 0]} castShadow>
            <sphereGeometry args={[0.08]} />
            <meshStandardMaterial color="#fdbcb4" roughness={0.6} />
          </mesh>
        </group>

        {/* Right Arm */}
        <group ref={rightArmRef} position={[0.4, 0.3, 0]}>
          {/* Upper arm */}
          <mesh position={[0, -0.2, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.08, 0.4]} />
            <meshStandardMaterial color="#fdbcb4" roughness={0.6} />
          </mesh>
          
          {/* Forearm */}
          <mesh position={[0, -0.5, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 0.3]} />
            <meshStandardMaterial color="#fdbcb4" roughness={0.6} />
          </mesh>
          
          {/* Hand */}
          <mesh position={[0, -0.7, 0]} castShadow>
            <sphereGeometry args={[0.08]} />
            <meshStandardMaterial color="#fdbcb4" roughness={0.6} />
          </mesh>
        </group>
      </group>

      {/* Left Leg */}
      <group ref={leftLegRef} position={[-0.15, 0, 0]}>
        {/* Thigh */}
        <mesh position={[0, -0.3, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.1, 0.6]} />
          <meshStandardMaterial color="#2c3e50" roughness={0.8} />
        </mesh>
        
        {/* Shin */}
        <mesh position={[0, -0.8, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 0.4]} />
          <meshStandardMaterial color="#2c3e50" roughness={0.8} />
        </mesh>
        
        {/* Foot */}
        <mesh position={[0, -1.1, 0.1]} castShadow>
          <boxGeometry args={[0.15, 0.08, 0.3]} />
          <meshStandardMaterial color="#000000" roughness={0.9} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group ref={rightLegRef} position={[0.15, 0, 0]}>
        {/* Thigh */}
        <mesh position={[0, -0.3, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.1, 0.6]} />
          <meshStandardMaterial color="#2c3e50" roughness={0.8} />
        </mesh>
        
        {/* Shin */}
        <mesh position={[0, -0.8, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 0.4]} />
          <meshStandardMaterial color="#2c3e50" roughness={0.8} />
        </mesh>
        
        {/* Foot */}
        <mesh position={[0, -1.1, 0.1]} castShadow>
          <boxGeometry args={[0.15, 0.08, 0.3]} />
          <meshStandardMaterial color="#000000" roughness={0.9} />
        </mesh>
      </group>

      {/* Shadow plane for better ground contact */}
      <mesh position={[0, -1.2, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[0.5]} />
        <meshStandardMaterial 
          color="#000000" 
          transparent 
          opacity={0.2} 
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}

export default HumanModel
