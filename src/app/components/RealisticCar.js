import React, { useRef, useEffect, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

function RealisticCar(props) {
  const carRef = useRef()
  const keysPressed = useRef({})
  const { camera } = useThree()
  
  // Wheel references for rotation
  const frontLeftWheelRef = useRef()
  const frontRightWheelRef = useRef()
  const rearLeftWheelRef = useRef()
  const rearRightWheelRef = useRef()
  
  // Realistic car physics states
  const velocity = useRef(new THREE.Vector3(0, 0, 0))
  const acceleration = useRef(0)
  const steering = useRef(0)
  const wheelRotation = useRef(0)
  const steerAngle = useRef(0)
  const [isMoving, setIsMoving] = useState(false)
  const [currentSpeed, setCurrentSpeed] = useState(0)
  
  // Enhanced loading and drop states
  const [isLoading, setIsLoading] = useState(true)
  const [showCar, setShowCar] = useState(false)
  const [isInitialDrop, setIsInitialDrop] = useState(false)
  const verticalVelocity = useRef(0)
  const bounceCount = useRef(0)
  const hasLanded = useRef(false)
  const initialDropHeight = useRef(20)
  const [carOpacity, setCarOpacity] = useState(0)

  // Collision detection function - Updated to match repositioned obstacles
  const checkCollisions = (position) => {
    const obstacles = [
      // Updated obstacle positions to match Speed.js
      { pos: [12, 0, 6], size: 2 }, // Tree 1
      { pos: [-18, 0, -10], size: 2.5 }, // Tree 2
      { pos: [8, 0.5, -15], size: 1.5 }, // Rock 1
      { pos: [-10, 0.3, 18], size: 2 }, // Rock 2
      { pos: [22, 2.5, -8], size: 3 }, // Building 1
      { pos: [-15, 1.5, -25], size: 2 }, // Building 2
      { pos: [5, 0.5, 12], size: 1 }, // Cone 1
      { pos: [-8, 0.5, -5], size: 1 }, // Cone 2
      { pos: [2, 0.2, -30], size: 3 }, // Barrier 1
      { pos: [30, 0.2, 2], size: 2.5 }, // Barrier 2
      
      // LUXURY COLONY MANSION COLLISION BOUNDARIES - adjusted sizes
      { pos: [30, 0, 15], size: 12 }, // Mansion Villa 1
      { pos: [-35, 0, -10], size: 15 }, // Mansion Villa 2
      { pos: [15, 0, -35], size: 10 }, // Mansion Villa 3
      { pos: [-25, 0, 30], size: 13 }, // Mansion Villa 4
      { pos: [45, 0, -25], size: 16 }, // Mansion Villa 5
      
      // Additional Luxury Homes - repositioned
      { pos: [52, 0, 12], size: 6 }, // Luxury Home 6
      { pos: [-52, 0, 8], size: 5 }, // Luxury Home 7
      { pos: [28, 0, 42], size: 6 }, // Luxury Home 8
      
      // Colony Infrastructure - repositioned
      { pos: [0, 0, -60], size: 5 }, // Colony entrance gate
      { pos: [6, 0, 22], size: 1.2 }, // Street light 1
      { pos: [-6, 0, -22], size: 1.2 }, // Street light 2
      { pos: [22, 0, 6], size: 1.2 }, // Street light 3
      
      // Exponents Solution Name Object
      { pos: [0, 0, 10], size: 3.5 }, // Exponents Solution Name Monument
    ]

    for (let obstacle of obstacles) {
      const distance = Math.sqrt(
        Math.pow(position.x - obstacle.pos[0], 2) +
        Math.pow(position.z - obstacle.pos[2], 2)
      )
      
      if (distance < obstacle.size) {
        return {
          collision: true,
          normal: new THREE.Vector3(
            (position.x - obstacle.pos[0]) / distance,
            0,
            (position.z - obstacle.pos[2]) / distance
          ),
          obstacleType: obstacle.size > 10 ? 'mansion' : (obstacle.size > 5 ? 'building' : 'small')
        }
      }
    }
    return { collision: false }
  }

  useEffect(() => {
    const handleKeyDown = (event) => {
      keysPressed.current[event.code] = true
    }

    const handleKeyUp = (event) => {
      keysPressed.current[event.code] = false
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])

  // Loading sequence effect with smooth car appearance
  useEffect(() => {
    // Simulate smooth loading
    const loadingTimer = setTimeout(() => {
      setIsLoading(false)
      setShowCar(true)
      
      // Smooth car fade-in
      const fadeInTimer = setTimeout(() => {
        setCarOpacity(1)
        
        // Start drop animation after car appears
        setTimeout(() => {
          setIsInitialDrop(true)
        }, 300)
      }, 200)
      
      return () => clearTimeout(fadeInTimer)
    }, 2000)

    return () => clearTimeout(loadingTimer)
  }, [])

  useFrame((state, delta) => {
    if (!carRef.current || !showCar) return

    // Enhanced initial drop and bounce physics
    if (isInitialDrop && !hasLanded.current) {
      const gravity = -0.4 // Slightly slower for smoother effect
      const bounceIntensity = 0.75 // More bouncy
      const groundLevel = 0
      
      // Apply gravity with smoother acceleration
      verticalVelocity.current += gravity * delta * 50
      
      // Update car position with smooth movement
      carRef.current.position.y += verticalVelocity.current * delta * 50
      
      // Add subtle rotation during fall for realism
      if (carRef.current.position.y > 5) {
        carRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 2) * 0.1
        carRef.current.rotation.z = Math.cos(state.clock.elapsedTime * 1.5) * 0.05
      }
      
      // Check if car hits ground
      if (carRef.current.position.y <= groundLevel) {
        carRef.current.position.y = groundLevel
        
        // Enhanced bounce effect with smooth transitions
        if (Math.abs(verticalVelocity.current) > 0.3) {
          verticalVelocity.current = -verticalVelocity.current * bounceIntensity
          bounceCount.current += 1
          
          // Smooth dramatic effects based on bounce intensity
          const bounceStrength = Math.abs(verticalVelocity.current)
          
          // Progressive car rotation that settles over time
          const rotationIntensity = bounceStrength * (1 - bounceCount.current * 0.2)
          carRef.current.rotation.x += (Math.random() - 0.5) * rotationIntensity * 0.3
          carRef.current.rotation.z += (Math.random() - 0.5) * rotationIntensity * 0.2
          
          // Smooth camera shake with decay
          const shakeIntensity = bounceStrength * 0.4 * (1 - bounceCount.current * 0.15)
          camera.position.x += (Math.random() - 0.5) * shakeIntensity
          camera.position.y += (Math.random() - 0.5) * shakeIntensity * 0.8
          camera.position.z += (Math.random() - 0.5) * shakeIntensity * 0.6
          
        } else {
          // Final smooth landing
          verticalVelocity.current = 0
          hasLanded.current = true
          
          // Smooth settling of car rotation
          const settleInterval = setInterval(() => {
            carRef.current.rotation.x = THREE.MathUtils.lerp(carRef.current.rotation.x, 0, 0.1)
            carRef.current.rotation.z = THREE.MathUtils.lerp(carRef.current.rotation.z, 0, 0.1)
            
            if (Math.abs(carRef.current.rotation.x) < 0.01 && Math.abs(carRef.current.rotation.z) < 0.01) {
              carRef.current.rotation.x = 0
              carRef.current.rotation.z = 0
              clearInterval(settleInterval)
            }
          }, 16)
          
          // Smooth transition to normal physics
          setTimeout(() => {
            setIsInitialDrop(false)
          }, 800)
        }
      }
      
      // Don't apply normal physics during initial drop
      return
    }

    // ...existing normal physics code...
    const maxSpeed = 0.4
    const maxReverseSpeed = 0.25
    const accelerationForce = 0.018
    const reverseAcceleration = 0.012
    const brakeForce = 0.04
    const friction = 0.94
    const steeringSensitivity = 0.025
    const bounceFactor = 0.7
    const maxSteerAngle = Math.PI / 5 // 36 degrees max steering
    
    // Reset acceleration and steering
    acceleration.current = 0
    steering.current = 0
    
    // Fixed Forward/Backward/Reverse movement
    if (keysPressed.current['KeyW'] || keysPressed.current['ArrowUp']) {
      // Always forward acceleration
      acceleration.current = accelerationForce
    }
    if (keysPressed.current['KeyS'] || keysPressed.current['ArrowDown']) {
      // Check current movement direction for smart braking/reverse
      const currentSpeed = velocity.current.length()
      
      if (currentSpeed > 0.05) {
        // Calculate if we're moving forward or backward
        const forwardDirection = new THREE.Vector3(-Math.sin(carRef.current.rotation.y), 0, -Math.cos(carRef.current.rotation.y))
        const velocityDirection = velocity.current.clone().normalize()
        const dotProduct = forwardDirection.dot(velocityDirection)
        
        if (dotProduct > 0.1) {
          // Moving forward - apply brakes
          acceleration.current = -brakeForce
        } else {
          // Moving backward or sideways - continue reverse
          acceleration.current = -reverseAcceleration
        }
      } else {
        // Stationary or very slow - start reverse
        acceleration.current = -reverseAcceleration
      }
    }
    
    // Fixed steering with proper direction handling
    const currentSpeed = velocity.current.length()
    const speedFactor = Math.min(currentSpeed / maxSpeed, 1)
    
    if (currentSpeed > 0.015) {
      // Calculate movement direction more accurately
      const forwardDirection = new THREE.Vector3(-Math.sin(carRef.current.rotation.y), 0, -Math.cos(carRef.current.rotation.y))
      const velocityDirection = velocity.current.clone().normalize()
      const dotProduct = forwardDirection.dot(velocityDirection)
      
      // Only reverse steering when clearly moving backward
      const steerDirection = dotProduct > -0.3 ? 1 : -1
      
      if (keysPressed.current['KeyA'] || keysPressed.current['ArrowLeft']) {
        steering.current = steeringSensitivity * speedFactor * steerDirection
        steerAngle.current = Math.min(steerAngle.current + 0.08, maxSteerAngle)
      }
      if (keysPressed.current['KeyD'] || keysPressed.current['ArrowRight']) {
        steering.current = -steeringSensitivity * speedFactor * steerDirection
        steerAngle.current = Math.max(steerAngle.current - 0.08, -maxSteerAngle)
      }
    }
    
    // Return steering wheel to center when not steering
    if (!keysPressed.current['KeyA'] && !keysPressed.current['ArrowLeft'] && 
        !keysPressed.current['KeyD'] && !keysPressed.current['ArrowRight']) {
      steerAngle.current = THREE.MathUtils.lerp(steerAngle.current, 0, 0.12)
    }
    
    // Enhanced drift/strafe movement
    if (keysPressed.current['KeyQ']) {
      const strafeForce = new THREE.Vector3(-Math.cos(carRef.current.rotation.y), 0, Math.sin(carRef.current.rotation.y))
      strafeForce.multiplyScalar(0.12 * (1 + speedFactor * 0.3))
      velocity.current.add(strafeForce)
    }
    
    if (keysPressed.current['KeyE']) {
      const strafeForce = new THREE.Vector3(Math.cos(carRef.current.rotation.y), 0, -Math.sin(carRef.current.rotation.y))
      strafeForce.multiplyScalar(0.12 * (1 + speedFactor * 0.3))
      velocity.current.add(strafeForce)
    }
    
    // Apply steering to rotation
    carRef.current.rotation.y += steering.current
    
    // Calculate forward direction (fixed)
    const forward = new THREE.Vector3(-Math.sin(carRef.current.rotation.y), 0, -Math.cos(carRef.current.rotation.y))
    
    // Apply acceleration in forward direction
    const accelerationVector = forward.clone().multiplyScalar(acceleration.current)
    velocity.current.add(accelerationVector)
    
    // Apply friction
    velocity.current.multiplyScalar(friction)
    
    // Fixed speed limiting
    const speed = velocity.current.length()
    if (speed > 0) {
      const forwardDirection = new THREE.Vector3(-Math.sin(carRef.current.rotation.y), 0, -Math.cos(carRef.current.rotation.y))
      const velocityDirection = velocity.current.clone().normalize()
      const dotProduct = forwardDirection.dot(velocityDirection)
      
      // Determine if moving forward or backward
      const isMovingForward = dotProduct > 0
      const speedLimit = isMovingForward ? maxSpeed : maxReverseSpeed
      
      if (speed > speedLimit) {
        velocity.current.normalize().multiplyScalar(speedLimit)
      }
    }
    
    // Update speed display
    const displaySpeed = Math.round(velocity.current.length() * 100)
    setCurrentSpeed(displaySpeed)
    
    // Fixed wheel rotation calculation
    const wheelCircumference = 2 * Math.PI * 0.35
    const distanceTraveled = velocity.current.length()
    
    // Determine correct wheel rotation direction
    if (velocity.current.length() > 0.01) {
      const forwardDirection = new THREE.Vector3(-Math.sin(carRef.current.rotation.y), 0, -Math.cos(carRef.current.rotation.y))
      const velocityDirection = velocity.current.clone().normalize()
      const dotProduct = forwardDirection.dot(velocityDirection)
      
      // Positive rotation for forward, negative for reverse
      const wheelDirection = dotProduct > 0 ? 1 : -1
      wheelRotation.current += (distanceTraveled / wheelCircumference) * 12 * wheelDirection
    }
    
    // Apply wheel rotations
    if (frontLeftWheelRef.current) {
      frontLeftWheelRef.current.rotation.x = wheelRotation.current
      frontLeftWheelRef.current.rotation.y = steerAngle.current
    }
    if (frontRightWheelRef.current) {
      frontRightWheelRef.current.rotation.x = wheelRotation.current
      frontRightWheelRef.current.rotation.y = steerAngle.current
    }
    if (rearLeftWheelRef.current) {
      rearLeftWheelRef.current.rotation.x = wheelRotation.current
    }
    if (rearRightWheelRef.current) {
      rearRightWheelRef.current.rotation.x = wheelRotation.current
    }
    
    // Store current position before movement
    const previousPosition = carRef.current.position.clone()
    
    // Calculate new position
    const newPosition = previousPosition.clone().add(velocity.current)
    
    // Check for collisions at new position
    const collisionResult = checkCollisions(newPosition)
    
    if (collisionResult.collision) {
      const impactSpeed = velocity.current.length()
      const normal = collisionResult.normal
      
      // Enhanced bounce effects based on obstacle type
      let bounceIntensity = bounceFactor
      let upwardBounce = 0.3
      let spinMultiplier = 0.15
      
      // Special handling for Exponents Solution name object
      const hitExponentsName = Math.sqrt(
        Math.pow(newPosition.x - 0, 2) + Math.pow(newPosition.z - 10, 2)
      ) < 4
      
      if (hitExponentsName) {
        // Extra bouncy and dramatic for name object
        bounceIntensity = 1.3
        upwardBounce = 1.2
        spinMultiplier = 0.5
        
        // Spectacular screen shake for hitting the name
        if (impactSpeed > 0.05) {
          const shakeIntensity = impactSpeed * 12
          camera.position.x += (Math.random() - 0.5) * shakeIntensity * 0.3
          camera.position.y += (Math.random() - 0.5) * shakeIntensity * 0.3
          camera.position.z += (Math.random() - 0.5) * shakeIntensity * 0.2
        }
      } else if (collisionResult.obstacleType === 'mansion') {
        // Strongest bounce for mansion collisions
        bounceIntensity = 1.1
        upwardBounce = 0.8
        spinMultiplier = 0.35
        
        // Dramatic screen shake for mansion impacts
        if (impactSpeed > 0.1) {
          const shakeIntensity = impactSpeed * 8
          camera.position.x += (Math.random() - 0.5) * shakeIntensity * 0.2
          camera.position.y += (Math.random() - 0.5) * shakeIntensity * 0.2
          camera.position.z += (Math.random() - 0.5) * shakeIntensity * 0.15
        }
      } else if (collisionResult.obstacleType === 'building') {
        // Strong bounce for building collisions
        bounceIntensity = 0.95
        upwardBounce = 0.6
        spinMultiplier = 0.25
        
        if (impactSpeed > 0.15) {
          const shakeIntensity = impactSpeed * 6
          camera.position.x += (Math.random() - 0.5) * shakeIntensity * 0.15
          camera.position.y += (Math.random() - 0.5) * shakeIntensity * 0.15
          camera.position.z += (Math.random() - 0.5) * shakeIntensity * 0.1
        }
      }
      
      // Enhanced velocity reflection with proper physics
      const reflectedVelocity = velocity.current.clone().reflect(normal)
      
      // Add some randomness to the bounce for realism
      const randomFactor = new THREE.Vector3(
        (Math.random() - 0.5) * 0.1,
        0,
        (Math.random() - 0.5) * 0.1
      )
      reflectedVelocity.add(randomFactor)
      
      velocity.current.copy(reflectedVelocity.multiplyScalar(bounceIntensity))
      
      // Enhanced upward bounce with impact-based intensity
      if (impactSpeed > 0.05) {
        carRef.current.position.y += upwardBounce * impactSpeed * 2
      }
      
      // Apply rotational spin from impact
      const spinForce = (Math.random() - 0.5) * spinMultiplier * impactSpeed
      carRef.current.rotation.y += spinForce
      
      // Additional dramatic effects for major collisions
      if (hitExponentsName || collisionResult.obstacleType === 'mansion' || collisionResult.obstacleType === 'building') {
        // Random car rotation for dramatic effect
        carRef.current.rotation.x += (Math.random() - 0.5) * 0.15 * impactSpeed
        carRef.current.rotation.z += (Math.random() - 0.5) * 0.25 * impactSpeed
        
        // Push car away from obstacle more aggressively
        const pushDirection = normal.clone().multiplyScalar(2 * impactSpeed)
        carRef.current.position.add(pushDirection)
      }
      
      // Prevent moving into obstacle
      carRef.current.position.copy(previousPosition)
      
      // Enhanced screen shake for all impacts
      if (impactSpeed > 0.2) {
        const shakeIntensity = impactSpeed * 4
        camera.position.x += (Math.random() - 0.5) * shakeIntensity * 0.12
        camera.position.y += (Math.random() - 0.5) * shakeIntensity * 0.12
      }
    } else {
      carRef.current.position.copy(newPosition)
    }
    
    // Visual effects with enhanced reverse indicators
    const visualSpeedFactor = velocity.current.length() / maxSpeed
    setIsMoving(visualSpeedFactor > 0.03)
    
    // Enhanced car tilting
    const tiltAmount = steering.current * visualSpeedFactor * 15
    carRef.current.rotation.z = THREE.MathUtils.lerp(carRef.current.rotation.z, tiltAmount, 0.08)
    
    // Realistic suspension bounce
    const bounceOffset = Math.sin(state.clock.elapsedTime * 12) * visualSpeedFactor * 0.03
    if (carRef.current.position.y > bounceOffset) {
      carRef.current.position.y = THREE.MathUtils.lerp(carRef.current.position.y, bounceOffset, 0.15)
    }
    
    // Enhanced dynamic camera system with FOV adjustment
    const carPosition = carRef.current.position
    const carRotation = carRef.current.rotation.y
    
    const cameraDistance = 10 + visualSpeedFactor * 3
    const cameraHeight = 5 + visualSpeedFactor * 1.5
    
    // Calculate turning intensity for FOV adjustment
    const turningIntensity = Math.abs(steering.current) * speedFactor
    const baseFOV = 65
    const maxFOVIncrease = 15
    const speedFOVIncrease = visualSpeedFactor * 8
    const turnFOVIncrease = turningIntensity * maxFOVIncrease * 100
    
    // Dynamic FOV based on speed and turning
    const targetFOV = baseFOV + speedFOVIncrease + turnFOVIncrease
    const currentFOV = camera.fov
    
    // Smooth FOV transition
    camera.fov = THREE.MathUtils.lerp(currentFOV, Math.min(targetFOV, 85), 0.05)
    camera.updateProjectionMatrix()
    
    // Enhanced camera positioning based on turning
    const lateralOffset = steering.current * speedFactor * 5
    const anticipationOffset = visualSpeedFactor * 2
    
    const idealCameraPosition = {
      x: carPosition.x + Math.sin(carRotation) * cameraDistance + Math.cos(carRotation) * lateralOffset,
      y: carPosition.y + cameraHeight,
      z: carPosition.z + Math.cos(carRotation) * cameraDistance - Math.sin(carRotation) * lateralOffset
    }
    
    // Look-ahead point for smoother camera movement during turns
    const lookAheadDistance = 2 + visualSpeedFactor * 3
    const lookAheadPoint = {
      x: carPosition.x - Math.sin(carRotation) * lookAheadDistance,
      y: carPosition.y + 0.8,
      z: carPosition.z - Math.cos(carRotation) * lookAheadDistance
    }
    
    camera.position.lerp(new THREE.Vector3(idealCameraPosition.x, idealCameraPosition.y, idealCameraPosition.z), 0.06)
    camera.lookAt(lookAheadPoint.x, lookAheadPoint.y, lookAheadPoint.z)
  })

  // Initialize car position when drop starts
  useEffect(() => {
    if (carRef.current && isInitialDrop) {
      carRef.current.position.set(0, initialDropHeight.current, 0)
      verticalVelocity.current = 0
      bounceCount.current = 0
      hasLanded.current = false
    }
  }, [isInitialDrop])

  // Don't render car during loading
  if (!showCar) return null

  return (
    <group 
      ref={carRef} 
      {...props} 
      dispose={null}
      renderOrder={1}
    >
      {/* Car body with fixed material properties */}
      <group 
        position={[0, 0.4, 0]}
      >
        {/* Main chassis - Fixed material properties */}
        <mesh 
          castShadow 
          receiveShadow
          renderOrder={10}
        >
          <boxGeometry args={[1.2, 0.2, 2.8]} />
          <meshStandardMaterial 
            color="#dc2626" 
            metalness={0.6} 
            roughness={0.3}
          />
        </mesh>
        
        {/* Main cabin - Fixed material */}
        <mesh 
          position={[0, 0.4, -0.1]} 
          castShadow 
          receiveShadow
          renderOrder={11}
        >
          <boxGeometry args={[1.1, 0.8, 2.0]} />
          <meshStandardMaterial 
            color="#b91c1c" 
            metalness={0.4} 
            roughness={0.4}
          />
        </mesh>
        
        {/* Front section - smaller hood */}
        <mesh position={[0, 0.15, 1.0]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 0.3, 0.8]} />
          <meshStandardMaterial color="#dc2626" metalness={0.6} roughness={0.3} />
        </mesh>
        
        {/* Rear hatch section - smaller */}
        <mesh position={[0, 0.55, -1.2]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 0.7, 0.7]} />
          <meshStandardMaterial color="#b91c1c" metalness={0.5} roughness={0.3} />
        </mesh>
        
        {/* Windshield - smaller */}
        <mesh position={[0, 0.65, 0.4]} rotation={[-0.2, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.0, 0.6, 0.06]} />
          <meshStandardMaterial color="#87ceeb" transparent opacity={0.7} />
        </mesh>
        
        {/* Rear hatch window - smaller */}
        <mesh position={[0, 0.8, -1.2]} rotation={[0.3, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.0, 0.6, 0.06]} />
          <meshStandardMaterial color="#87ceeb" transparent opacity={0.7} />
        </mesh>
        
        {/* Side windows - smaller */}
        <mesh position={[-0.55, 0.6, -0.05]} castShadow receiveShadow>
          <boxGeometry args={[0.04, 0.4, 1.3]} />
          <meshStandardMaterial color="#87ceeb" transparent opacity={0.7} />
        </mesh>
        <mesh position={[0.55, 0.6, -0.05]} castShadow receiveShadow>
          <boxGeometry args={[0.04, 0.4, 1.3]} />
          <meshStandardMaterial color="#87ceeb" transparent opacity={0.7} />
        </mesh>
        
        {/* Modern hatchback headlights - smaller */}
        <mesh position={[-0.3, 0.25, 1.4]} castShadow>
          <boxGeometry args={[0.2, 0.1, 0.08]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0.3, 0.25, 1.4]} castShadow>
          <boxGeometry args={[0.2, 0.1, 0.08]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} />
        </mesh>
        
        {/* Front bumper - smaller */}
        <mesh position={[0, 0.08, 1.45]} castShadow receiveShadow>
          <boxGeometry args={[1.0, 0.15, 0.15]} />
          <meshStandardMaterial color="#2d2d2d" metalness={0.3} roughness={0.7} />
        </mesh>
        
        {/* Rear spoiler - smaller */}
        <mesh position={[0, 1.0, -1.5]} castShadow>
          <boxGeometry args={[0.8, 0.04, 0.2]} />
          <meshStandardMaterial color="#dc2626" metalness={0.6} roughness={0.3} />
        </mesh>
        
        {/* Side mirrors - smaller */}
        <mesh position={[-0.6, 0.65, 0.3]} castShadow>
          <boxGeometry args={[0.08, 0.06, 0.08]} />
          <meshStandardMaterial color="#2d2d2d" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0.6, 0.65, 0.3]} castShadow>
          <boxGeometry args={[0.08, 0.06, 0.08]} />
          <meshStandardMaterial color="#2d2d2d" metalness={0.7} roughness={0.3} />
        </mesh>
        
        {/* Front grille - smaller */}
        <mesh position={[0, 0.18, 1.42]} castShadow>
          <boxGeometry args={[0.7, 0.15, 0.04]} />
          <meshStandardMaterial color="#2d2d2d" metalness={0.8} roughness={0.2} />
        </mesh>
        
        {/* Door handles - smaller */}
        <mesh position={[-0.58, 0.45, 0.15]} castShadow>
          <boxGeometry args={[0.03, 0.06, 0.1]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh position={[0.58, 0.45, 0.15]} castShadow>
          <boxGeometry args={[0.03, 0.06, 0.1]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.9} roughness={0.1} />
        </mesh>
        
        {/* Rear door handles - smaller */}
        <mesh position={[-0.58, 0.45, -0.4]} castShadow>
          <boxGeometry args={[0.03, 0.06, 0.1]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh position={[0.58, 0.45, -0.4]} castShadow>
          <boxGeometry args={[0.03, 0.06, 0.1]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.9} roughness={0.1} />
        </mesh>
        
        {/* Brand badge - smaller */}
        <mesh position={[0, 0.25, 1.4]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.01]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.8} roughness={0.1} />
        </mesh>
        
        {/* Rear badge - smaller */}
        <mesh position={[0, 0.6, -1.5]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.01]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.8} roughness={0.1} />
        </mesh>
        
        {/* Fog lights - smaller */}
        <mesh position={[-0.4, 0.12, 1.35]} castShadow>
          <sphereGeometry args={[0.06]} />
          <meshStandardMaterial color="#ffffaa" emissive="#ffffaa" emissiveIntensity={0.2} />
        </mesh>
        <mesh position={[0.4, 0.12, 1.35]} castShadow>
          <sphereGeometry args={[0.06]} />
          <meshStandardMaterial color="#ffffaa" emissive="#ffffaa" emissiveIntensity={0.2} />
        </mesh>
      </group>
      
      {/* Wheels with fixed materials */}
      {/* Front Left Wheel - Fixed materials */}
      <group 
        ref={frontLeftWheelRef} 
        position={[-0.6, 0.2, 0.8]}
        renderOrder={20}
      >
        <mesh 
          castShadow 
          rotation={[0, 0, Math.PI/2]}
          renderOrder={21}
        >
          <cylinderGeometry args={[0.2, 0.2, 0.15]} />
          <meshStandardMaterial 
            color="#0d0d0d" 
            roughness={0.9}
          />
        </mesh>
        {/* Modern alloy wheel design */}
        <mesh 
          rotation={[0, 0, Math.PI/2]}
          renderOrder={22}
        >
          <cylinderGeometry args={[0.15, 0.15, 0.16]} />
          <meshStandardMaterial 
            color="#c0c0c0" 
            metalness={0.9} 
            roughness={0.1}
          />
        </mesh>
        {/* Center cap */}
        <mesh 
          rotation={[0, 0, Math.PI/2]}
          renderOrder={23}
        >
          <cylinderGeometry args={[0.04, 0.04, 0.17]} />
          <meshStandardMaterial 
            color="#dc2626" 
            metalness={0.8} 
            roughness={0.2}
          />
        </mesh>
      </group>
      
      {/* Front Right Wheel - smaller */}
      <group ref={frontRightWheelRef} position={[0.6, 0.2, 0.8]}>
        <mesh castShadow rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.2, 0.2, 0.15]} />
          <meshStandardMaterial color="#0d0d0d" roughness={0.9} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.15, 0.15, 0.16]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.04, 0.04, 0.17]} />
          <meshStandardMaterial color="#dc2626" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
      
      {/* Rear Left Wheel - smaller */}
      <group ref={rearLeftWheelRef} position={[-0.6, 0.2, -0.8]}>
        <mesh castShadow rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.2, 0.2, 0.15]} />
          <meshStandardMaterial color="#0d0d0d" roughness={0.9} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.15, 0.15, 0.16]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.04, 0.04, 0.17]} />
          <meshStandardMaterial color="#dc2626" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
      
      {/* Rear Right Wheel - smaller */}
      <group ref={rearRightWheelRef} position={[0.6, 0.2, -0.8]}>
        <mesh castShadow rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.2, 0.2, 0.15]} />
          <meshStandardMaterial color="#0d0d0d" roughness={0.9} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.15, 0.15, 0.16]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.04, 0.04, 0.17]} />
          <meshStandardMaterial color="#dc2626" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>

      {/* Effects with proper conditional rendering and fixed materials */}
      {isMoving && (
        <group 
          position={[0.2, 0.15, -1.4]}
          renderOrder={30}
        >
          <mesh renderOrder={31}>
            <sphereGeometry args={[0.03]} />
            <meshBasicMaterial 
              color="#555555" 
              transparent={true}
              opacity={0.4}
            />
          </mesh>
          <mesh 
            position={[0.03, 0.03, -0.08]}
            renderOrder={32}
          >
            <sphereGeometry args={[0.04]} />
            <meshBasicMaterial 
              color="#777777" 
              transparent={true}
              opacity={0.3}
            />
          </mesh>
        </group>
      )}
      
      {/* Brake lights - Fixed materials */}
      {keysPressed.current?.['KeyS'] && (
        <>
          <mesh 
            position={[-0.35, 0.45, -1.4]}
            renderOrder={40}
          >
            <boxGeometry args={[0.15, 0.08, 0.04]} />
            <meshBasicMaterial 
              color="#ff0000" 
              emissive="#ff0000" 
              emissiveIntensity={0.8}
            />
          </mesh>
          <mesh 
            position={[0.35, 0.45, -1.4]}
            renderOrder={40}
          >
            <boxGeometry args={[0.15, 0.08, 0.04]} />
            <meshBasicMaterial 
              color="#ff0000" 
              emissive="#ff0000" 
              emissiveIntensity={0.8}
            />
          </mesh>
        </>
      )}
      
      {/* Turn signals - Fixed materials */}
      {keysPressed.current?.['KeyA'] && (
        <mesh 
          position={[-0.4, 0.22, 1.35]}
          renderOrder={41}
        >
          <sphereGeometry args={[0.04]} />
          <meshBasicMaterial 
            color="#ffaa00" 
            emissive="#ffaa00" 
            emissiveIntensity={0.6}
          />
        </mesh>
      )}
      {keysPressed.current?.['KeyD'] && (
        <mesh 
          position={[0.4, 0.22, 1.35]}
          renderOrder={41}
        >
          <sphereGeometry args={[0.04]} />
          <meshBasicMaterial 
            color="#ffaa00" 
            emissive="#ffaa00" 
            emissiveIntensity={0.6}
          />
        </mesh>
      )}
    </group>
  )
}  

export default RealisticCar
