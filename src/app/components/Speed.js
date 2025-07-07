"use client"
import React, { useRef, useEffect, useState } from 'react'
import { Environment, OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import HumanModel from './HumanModel'

function RealisticCar(props) {
  const carRef = useRef()
  const keysPressed = useRef({})
  const { camera, gl } = useThree()
  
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
  const initialDropHeight = useRef(20) // Start higher for more dramatic effect
  const loadingProgress = useRef(0)

  // Collision detection function - Fixed overlapping obstacles
  const checkCollisions = (position) => {
    const obstacles = [
      // Trees - repositioned to avoid overlap
      { pos: [12, 0, 6], size: 2 }, // Tree 1 - moved away from others
      { pos: [-18, 0, -10], size: 2.5 }, // Tree 2 - moved away from mansion
      
      // Rocks - repositioned with proper spacing
      { pos: [8, 0.5, -15], size: 1.5 }, // Rock 1 - moved away from mansion
      { pos: [-10, 0.3, 18], size: 2 }, // Rock 2 - moved away from mansion
      
      // Buildings - repositioned to avoid road overlap
      { pos: [22, 2.5, -8], size: 3 }, // Building 1 - reduced size, moved away from roads
      { pos: [-15, 1.5, -25], size: 2 }, // Building 2 - moved away from mansion
      
      // Traffic cones - repositioned away from major structures
      { pos: [5, 0.5, 12], size: 1 }, // Cone 1 - moved away from monument
      { pos: [-8, 0.5, -5], size: 1 }, // Cone 2 - moved away from road intersection
      
      // Barriers - repositioned to not block main roads
      { pos: [2, 0.2, -30], size: 3 }, // Barrier 1 - moved further from center
      { pos: [30, 0.2, 2], size: 2.5 }, // Barrier 2 - reduced size, moved from main road
      
      // LUXURY COLONY MANSION COLLISION BOUNDARIES - adjusted to prevent overlap
      { pos: [30, 0, 15], size: 12 }, // Mansion Villa 1 - reduced from 15 to 12
      { pos: [-35, 0, -10], size: 15 }, // Mansion Villa 2 - reduced from 18 to 15
      { pos: [15, 0, -35], size: 10 }, // Mansion Villa 3 - reduced from 12 to 10
      { pos: [-25, 0, 30], size: 13 }, // Mansion Villa 4 - reduced from 16 to 13
      { pos: [45, 0, -25], size: 16 }, // Mansion Villa 5 - reduced from 20 to 16
      
      // Additional Luxury Homes - repositioned to avoid overlap
      { pos: [52, 0, 12], size: 6 }, // Luxury Home 6 - moved and reduced size
      { pos: [-52, 0, 8], size: 5 }, // Luxury Home 7 - moved and reduced size
      { pos: [28, 0, 42], size: 6 }, // Luxury Home 8 - moved and reduced size
      
      // Colony Infrastructure - repositioned away from roads
      { pos: [0, 0, -60], size: 5 }, // Colony entrance gate - reduced size
      { pos: [6, 0, 22], size: 1.2 }, // Street light 1 - moved away from road center
      { pos: [-6, 0, -22], size: 1.2 }, // Street light 2 - moved away from road center
      { pos: [22, 0, 6], size: 1.2 }, // Street light 3 - moved away from road center
      
      // Exponents Solution Name Object - updated name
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

  // Loading sequence effect
  useEffect(() => {
    // Simulate loading with smooth progress
    const loadingInterval = setInterval(() => {
      loadingProgress.current += Math.random() * 15 + 5
      
      if (loadingProgress.current >= 100) {
        loadingProgress.current = 100
        clearInterval(loadingInterval)
        
        // Smooth transition from loading to car drop
        setTimeout(() => {
          setIsLoading(false)
          setShowCar(true)
          
          // Start drop animation after car appears
          setTimeout(() => {
            setIsInitialDrop(true)
          }, 200)
        }, 500)
      }
    }, 100)

    return () => clearInterval(loadingInterval)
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

    const maxSpeed = 0.4
    const maxReverseSpeed = 0.25
    const accelerationForce = 0.018
    const reverseAcceleration = 0.012
    const brakeForce = 0.04
    const friction = 0.94
    const steeringSensitivity = 0.025
    const bounceFactor = 0.7
    
    // Realistic wheel steering limits
    const maxLeftSteerAngle = Math.PI / 5.5 // 33 degrees maximum left turn
    const maxRightSteerAngle = -Math.PI / 5.5 // 33 degrees maximum right turn
    const minSteerAngle = maxRightSteerAngle // Minimum is right turn limit
    const maxSteerAngleLimit = maxLeftSteerAngle // Maximum is left turn limit
    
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
    
    // Realistic front wheel steering physics with proper limits
    const currentSpeed = velocity.current.length()
    const steeringSpeedFactor = Math.min(currentSpeed / maxSpeed, 1)
    
    // Realistic steering input handling
    let steerInput = 0
    if (keysPressed.current['KeyA'] || keysPressed.current['ArrowLeft']) {
      steerInput = 1
    }
    if (keysPressed.current['KeyD'] || keysPressed.current['ArrowRight']) {
      steerInput = -1
    }
    
    // Apply realistic steering physics only when moving
    if (currentSpeed > 0.015) {
      // Calculate movement direction for proper steering response
      const forwardDirection = new THREE.Vector3(-Math.sin(carRef.current.rotation.y), 0, -Math.cos(carRef.current.rotation.y))
      const velocityDirection = velocity.current.clone().normalize()
      const dotProduct = forwardDirection.dot(velocityDirection)
      
      // Reverse steering when moving backward (like real cars)
      const steerDirection = dotProduct > -0.3 ? 1 : -1
      
      // Apply steering with speed-dependent sensitivity
      steering.current = steerInput * steeringSensitivity * steeringSpeedFactor * steerDirection
    }
    
    // Realistic front wheel angle calculation with strict limits
    if (steerInput !== 0 && currentSpeed > 0.005) {
      // Calculate target steering angle based on speed and input
      const speedBonus = Math.min(steeringSpeedFactor + 0.2, 1)
      const targetSteerAngle = steerInput * maxLeftSteerAngle * speedBonus
      
      // Apply strict steering angle limits
      const clampedTargetAngle = THREE.MathUtils.clamp(targetSteerAngle, minSteerAngle, maxSteerAngleLimit)
      steerAngle.current = THREE.MathUtils.lerp(steerAngle.current, clampedTargetAngle, 0.15)
      
      // Ensure we never exceed the physical limits
      steerAngle.current = THREE.MathUtils.clamp(steerAngle.current, minSteerAngle, maxSteerAngleLimit)
    } else {
      // Return wheels to center when not steering (like real cars)
      steerAngle.current = THREE.MathUtils.lerp(steerAngle.current, 0, 0.18)
    }
    
    // Apply realistic Ackermann steering geometry with limited angles
    // Inner wheel turns more than outer wheel for realistic turning
    const wheelbase = 1.8 // Distance between front and rear axles
    const trackWidth = 1.4 // Distance between left and right wheels
    
    let leftWheelAngle = steerAngle.current
    let rightWheelAngle = steerAngle.current
    
    // Apply Ackermann geometry when steering with proper limits
    if (Math.abs(steerAngle.current) > 0.01) {
      // Calculate turning radius based on current steering angle
      const turningRadius = Math.max(wheelbase / Math.tan(Math.abs(steerAngle.current)), wheelbase * 0.5)
      
      if (steerAngle.current > 0) { // Turning left
        // Left wheel (inner) turns more - with limits
        const innerAngle = Math.atan(wheelbase / Math.max(turningRadius - trackWidth / 2, wheelbase * 0.3))
        leftWheelAngle = THREE.MathUtils.clamp(innerAngle, minSteerAngle, maxSteerAngleLimit)
        
        // Right wheel (outer) turns less - with limits
        const outerAngle = Math.atan(wheelbase / (turningRadius + trackWidth / 2))
        rightWheelAngle = THREE.MathUtils.clamp(outerAngle, minSteerAngle, maxSteerAngleLimit)
      } else { // Turning right
        // Right wheel (inner) turns more - with limits
        const innerAngle = -Math.atan(wheelbase / Math.max(turningRadius - trackWidth / 2, wheelbase * 0.3))
        rightWheelAngle = THREE.MathUtils.clamp(innerAngle, minSteerAngle, maxSteerAngleLimit)
        
        // Left wheel (outer) turns less - with limits
        const outerAngle = -Math.atan(wheelbase / (turningRadius + trackWidth / 2))
        leftWheelAngle = THREE.MathUtils.clamp(outerAngle, minSteerAngle, maxSteerAngleLimit)
      }
    }
    
    // Additional safety check for wheel angles
    leftWheelAngle = THREE.MathUtils.clamp(leftWheelAngle, minSteerAngle, maxSteerAngleLimit)
    rightWheelAngle = THREE.MathUtils.clamp(rightWheelAngle, minSteerAngle, maxSteerAngleLimit)
    
    // Smooth wheel angle transitions for realistic movement
    if (frontLeftWheelRef.current && frontRightWheelRef.current) {
      // Store current wheel angles for smooth transitions
      const currentLeftAngle = frontLeftWheelRef.current.rotation.y || 0
      const currentRightAngle = frontRightWheelRef.current.rotation.y || 0
      
      // Apply smooth lerp to wheel angles
      const lerpSpeed = 0.12
      const smoothLeftAngle = THREE.MathUtils.lerp(currentLeftAngle, leftWheelAngle, lerpSpeed)
      const smoothRightAngle = THREE.MathUtils.lerp(currentRightAngle, rightWheelAngle, lerpSpeed)
      
      frontLeftWheelRef.current.rotation.y = smoothLeftAngle
      frontRightWheelRef.current.rotation.y = smoothRightAngle
    }
    
    // Fixed steering with proper direction handling
    const speedFactor = velocity.current.length() / maxSpeed
    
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
    
    // Apply realistic wheel rotations with properly limited steering angles
    if (frontLeftWheelRef.current) {
      frontLeftWheelRef.current.rotation.x = wheelRotation.current
      // leftWheelAngle already applied above with smooth transitions
    }
    if (frontRightWheelRef.current) {
      frontRightWheelRef.current.rotation.x = wheelRotation.current
      // rightWheelAngle already applied above with smooth transitions
    }
    if (rearLeftWheelRef.current) {
      rearLeftWheelRef.current.rotation.x = wheelRotation.current
      // Rear wheels don't steer - always straight
      rearLeftWheelRef.current.rotation.y = 0
    }
    if (rearRightWheelRef.current) {
      rearRightWheelRef.current.rotation.x = wheelRotation.current
      // Rear wheels don't steer - always straight
      rearRightWheelRef.current.rotation.y = 0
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
    <group ref={carRef} {...props} dispose={null}>
      {/* Modern Hatchback Car Body - SMALLER */}
      <group position={[0, 0.6, 0]}>
        {/* Main chassis - Much smaller hatchback proportions */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.2, 0.25, 2.8]} />
          <meshStandardMaterial color="#dc2626" metalness={0.6} roughness={0.3} />
        </mesh>
        
        {/* Main cabin - smaller and more compact */}
        <mesh position={[0, 0.5, -0.1]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 1.0, 2.2]} />
          <meshStandardMaterial color="#b91c1c" metalness={0.4} roughness={0.4} />
        </mesh>
        
        {/* Front section - much shorter hood */}
        <mesh position={[0, 0.15, 1.0]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 0.3, 0.8]} />
          <meshStandardMaterial color="#dc2626" metalness={0.6} roughness={0.3} />
        </mesh>
        
        {/* Rear hatch section - smaller */}
        <mesh position={[0, 0.65, -1.2]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 0.8, 0.8]} />
          <meshStandardMaterial color="#b91c1c" metalness={0.5} roughness={0.3} />
        </mesh>
        
        {/* Windshield - smaller */}
        <mesh position={[0, 0.8, 0.4]} rotation={[-0.2, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.0, 0.6, 0.06]} />
          <meshStandardMaterial color="#87ceeb" transparent opacity={0.7} />
        </mesh>
        
        {/* Rear hatch window - smaller */}
        <mesh position={[0, 0.9, -1.2]} rotation={[0.3, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.0, 0.6, 0.06]} />
          <meshStandardMaterial color="#87ceeb" transparent opacity={0.7} />
        </mesh>
        
        {/* Side windows - smaller */}
        <mesh position={[-0.55, 0.7, -0.05]} castShadow receiveShadow>
          <boxGeometry args={[0.04, 0.5, 1.4]} />
          <meshStandardMaterial color="#87ceeb" transparent opacity={0.7} />
        </mesh>
        <mesh position={[0.55, 0.7, -0.05]} castShadow receiveShadow>
          <boxGeometry args={[0.04, 0.5, 1.4]} />
          <meshStandardMaterial color="#87ceeb" transparent opacity={0.7} />
        </mesh>
        
        {/* Modern hatchback headlights - smaller */}
        <mesh position={[-0.25, 0.3, 1.4]} castShadow>
          <boxGeometry args={[0.2, 0.12, 0.08]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0.25, 0.3, 1.4]} castShadow>
          <boxGeometry args={[0.2, 0.12, 0.08]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} />
        </mesh>
        
        {/* Front bumper - smaller */}
        <mesh position={[0, 0.08, 1.45]} castShadow receiveShadow>
          <boxGeometry args={[1.0, 0.15, 0.15]} />
          <meshStandardMaterial color="#2d2d2d" metalness={0.3} roughness={0.7} />
        </mesh>
        
        {/* Rear spoiler - smaller */}
        <mesh position={[0, 1.2, -1.5]} castShadow>
          <boxGeometry args={[0.8, 0.05, 0.2]} />
          <meshStandardMaterial color="#dc2626" metalness={0.6} roughness={0.3} />
        </mesh>
        
        {/* Side mirrors - smaller */}
        <mesh position={[-0.6, 0.8, 0.3]} castShadow>
          <boxGeometry args={[0.08, 0.06, 0.1]} />
          <meshStandardMaterial color="#2d2d2d" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0.6, 0.8, 0.3]} castShadow>
          <boxGeometry args={[0.08, 0.06, 0.1]} />
          <meshStandardMaterial color="#2d2d2d" metalness={0.7} roughness={0.3} />
        </mesh>
        
        {/* Front grille - smaller */}
        <mesh position={[0, 0.22, 1.42]} castShadow>
          <boxGeometry args={[0.7, 0.15, 0.04]} />
          <meshStandardMaterial color="#2d2d2d" metalness={0.8} roughness={0.2} />
        </mesh>
        
        {/* Door handles - smaller */}
        <mesh position={[-0.58, 0.5, 0.15]} castShadow>
          <boxGeometry args={[0.03, 0.06, 0.12]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh position={[0.58, 0.5, 0.15]} castShadow>
          <boxGeometry args={[0.03, 0.06, 0.12]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.9} roughness={0.1} />
        </mesh>
        
        {/* Rear door handles - smaller */}
        <mesh position={[-0.58, 0.5, -0.45]} castShadow>
          <boxGeometry args={[0.03, 0.06, 0.12]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh position={[0.58, 0.5, -0.45]} castShadow>
          <boxGeometry args={[0.03, 0.06, 0.12]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.9} roughness={0.1} />
        </mesh>
        
        {/* Brand badge - smaller */}
        <mesh position={[0, 0.3, 1.4]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.01]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.8} roughness={0.1} />
        </mesh>
        
        {/* Rear badge - smaller */}
        <mesh position={[0, 0.7, -1.5]} castShadow>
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
      
      {/* BIGGER WHEELS - Much larger than before */}
      {/* Front Left Wheel - BIGGER */}
      <group ref={frontLeftWheelRef} position={[-0.7, 0.4, 0.9]}>
        <mesh castShadow rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.4, 0.4, 0.25]} />
          <meshStandardMaterial color="#0d0d0d" roughness={0.9} />
        </mesh>
        {/* Modern alloy wheel design - BIGGER */}
        <mesh rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.32, 0.32, 0.27]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.9} roughness={0.1} />
        </mesh>
        {/* Center cap - BIGGER */}
        <mesh rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.08, 0.08, 0.28]} />
          <meshStandardMaterial color="#dc2626" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
      
      {/* Front Right Wheel - BIGGER */}
      <group ref={frontRightWheelRef} position={[0.7, 0.4, 0.9]}>
        <mesh castShadow rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.4, 0.4, 0.25]} />
          <meshStandardMaterial color="#0d0d0d" roughness={0.9} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.32, 0.32, 0.27]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.08, 0.08, 0.28]} />
          <meshStandardMaterial color="#dc2626" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
      
      {/* Rear Left Wheel - BIGGER */}
      <group ref={rearLeftWheelRef} position={[-0.7, 0.4, -0.9]}>
        <mesh castShadow rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.4, 0.4, 0.25]} />
          <meshStandardMaterial color="#0d0d0d" roughness={0.9} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.32, 0.32, 0.27]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.08, 0.08, 0.28]} />
          <meshStandardMaterial color="#dc2626" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
      
      {/* Rear Right Wheel - BIGGER */}
      <group ref={rearRightWheelRef} position={[0.7, 0.4, -0.9]}>
        <mesh castShadow rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.4, 0.4, 0.25]} />
          <meshStandardMaterial color="#0d0d0d" roughness={0.9} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.32, 0.32, 0.27]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI/2]}>
          <cylinderGeometry args={[0.08, 0.08, 0.28]} />
          <meshStandardMaterial color="#dc2626" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>

      {/* Single exhaust pipe - typical for hatchbacks */}
      {isMoving && (
        <group position={[0.3, 0.2, -1.95]}>
          <mesh>
            <sphereGeometry args={[0.04]} />
            <meshBasicMaterial color="#555555" transparent opacity={0.4} />
          </mesh>
          <mesh position={[0.05, 0.05, -0.1]}>
            <sphereGeometry args={[0.05]} />
            <meshBasicMaterial color="#777777" transparent opacity={0.3} />
          </mesh>
        </group>
      )}
      
      {/* Brake lights when braking - modern hatchback taillights */}
      {keysPressed.current?.['KeyS'] && (
        <>
          <mesh position={[-0.5, 0.6, -1.95]}>
            <boxGeometry args={[0.2, 0.1, 0.05]} />
            <meshBasicMaterial color="#ff0000" emissive="#ff0000" emissiveIntensity={0.8} />
          </mesh>
          <mesh position={[0.5, 0.6, -1.95]}>
            <boxGeometry args={[0.2, 0.1, 0.05]} />
            <meshBasicMaterial color="#ff0000" emissive="#ff0000" emissiveIntensity={0.8} />
          </mesh>
        </>
      )}
      
      {/* Turn signals - integrated into headlights */}
      {keysPressed.current?.['KeyA'] && (
        <mesh position={[-0.6, 0.3, 1.85]}>
          <sphereGeometry args={[0.05]} />
          <meshBasicMaterial color="#ffaa00" emissive="#ffaa00" emissiveIntensity={0.6} />
        </mesh>
      )}
      {keysPressed.current?.['KeyD'] && (
        <mesh position={[0.6, 0.3, 1.85]}>
          <sphereGeometry args={[0.05]} />
          <meshBasicMaterial color="#ffaa00" emissive="#ffaa00" emissiveIntensity={0.6} />
        </mesh>
      )}
    </group>
  )
}

function Obstacles() {
  return (
    <>
      {/* EXPONENTS SOLUTION NAME MONUMENT */}
      <group position={[0, 0, 10]}>
        {/* Monument base platform */}
        <mesh position={[0, -0.3, 0]} receiveShadow>
          <cylinderGeometry args={[6, 6, 0.6]} />
          <meshStandardMaterial color="#4a5568" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.1, 0]} receiveShadow>
          <cylinderGeometry args={[5, 5, 0.2]} />
          <meshStandardMaterial color="#2d3748" roughness={0.7} />
        </mesh>
        
        {/* Decorative pillars - moved further away to not cover letters */}
        <mesh position={[-6, 1.5, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 3]} />
          <meshStandardMaterial color="#f7fafc" roughness={0.3} />
        </mesh>
        <mesh position={[6, 1.5, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 3]} />
          <meshStandardMaterial color="#f7fafc" roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.5, -6]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 3]} />
          <meshStandardMaterial color="#f7fafc" roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.5, 6]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 3]} />
          <meshStandardMaterial color="#f7fafc" roughness={0.3} />
        </mesh>
        
        {/* EXPONENTS - First line with increased gaps */}
        {/* E - First letter */}
        <mesh position={[-4.5, 2, 0]} castShadow>
          <boxGeometry args={[0.15, 1.5, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-4.2, 2.7, 0]} castShadow>
          <boxGeometry args={[0.35, 0.15, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-4.3, 2, 0]} castShadow>
          <boxGeometry args={[0.25, 0.15, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-4.2, 1.3, 0]} castShadow>
          <boxGeometry args={[0.35, 0.15, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* X - Second letter */}
        <mesh position={[-3.4, 2.4, 0]} rotation={[0, 0, 0.4]} castShadow>
          <boxGeometry args={[0.15, 1.5, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-3.4, 1.6, 0]} rotation={[0, 0, -0.4]} castShadow>
          <boxGeometry args={[0.15, 1.5, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* P - Third letter */}
        <mesh position={[-2.6, 2, 0]} castShadow>
          <boxGeometry args={[0.15, 1.5, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-2.35, 2.7, 0]} castShadow>
          <boxGeometry args={[0.35, 0.15, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-2.25, 2.35, 0]} castShadow>
          <boxGeometry args={[0.15, 0.7, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-2.35, 2, 0]} castShadow>
          <boxGeometry args={[0.35, 0.15, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* O - Fourth letter */}
        <mesh position={[-1.6, 2, 0]} castShadow>
          <boxGeometry args={[0.15, 1.5, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-1.35, 2, 0]} castShadow>
          <boxGeometry args={[0.15, 1.5, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-1.475, 2.7, 0]} castShadow>
          <boxGeometry args={[0.25, 0.15, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-1.475, 1.3, 0]} castShadow>
          <boxGeometry args={[0.25, 0.15, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* N - Fifth letter */}
        <mesh position={[-0.8, 2, 0]} castShadow>
          <boxGeometry args={[0.15, 1.5, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-0.55, 2, 0]} castShadow>
          <boxGeometry args={[0.15, 1.5, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-0.675, 2.2, 0]} rotation={[0, 0, 0.4]} castShadow>
          <boxGeometry args={[0.3, 0.15, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* E - Sixth letter */}
        <mesh position={[0.0, 2, 0]} castShadow>
          <boxGeometry args={[0.15, 1.5, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[0.25, 2.7, 0]} castShadow>
          <boxGeometry args={[0.35, 0.15, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[0.2, 2, 0]} castShadow>
          <boxGeometry args={[0.25, 0.15, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[0.25, 1.3, 0]} castShadow>
          <boxGeometry args={[0.35, 0.15, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* N - Seventh letter */}
        <mesh position={[0.8, 2, 0]} castShadow>
          <boxGeometry args={[0.15, 1.5, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[1.05, 2, 0]} castShadow>
          <boxGeometry args={[0.15, 1.5, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[0.925, 2.2, 0]} rotation={[0, 0, 0.4]} castShadow>
          <boxGeometry args={[0.3, 0.15, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* T - Eighth letter */}
        <mesh position={[1.6, 2, 0]} castShadow>
          <boxGeometry args={[0.15, 1.5, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[1.6, 2.7, 0]} castShadow>
          <boxGeometry args={[0.5, 0.15, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* S - Ninth letter */}
        <mesh position={[2.5, 2.7, 0]} castShadow>
          <boxGeometry args={[0.35, 0.15, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[2.35, 2.35, 0]} castShadow>
          <boxGeometry args={[0.15, 0.7, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[2.5, 2, 0]} castShadow>
          <boxGeometry args={[0.35, 0.15, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[2.65, 1.65, 0]} castShadow>
          <boxGeometry args={[0.15, 0.7, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[2.5, 1.3, 0]} castShadow>
          <boxGeometry args={[0.35, 0.15, 0.2]} />
          <meshStandardMaterial color="#e53e3e" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* SOLUTION - Second line with increased gaps */}
        {/* S - First letter */}
        <mesh position={[-3.5, 1.0, 0]} castShadow>
          <boxGeometry args={[0.25, 0.12, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-3.6, 0.75, 0]} castShadow>
          <boxGeometry args={[0.12, 0.5, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-3.5, 0.5, 0]} castShadow>
          <boxGeometry args={[0.25, 0.12, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-3.4, 0.25, 0]} castShadow>
          <boxGeometry args={[0.12, 0.5, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-3.5, 0, 0]} castShadow>
          <boxGeometry args={[0.25, 0.12, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* O - Second letter */}
        <mesh position={[-2.8, 0.5, 0]} castShadow>
          <boxGeometry args={[0.12, 1.0, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-2.55, 0.5, 0]} castShadow>
          <boxGeometry args={[0.12, 1.0, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-2.675, 1.0, 0]} castShadow>
          <boxGeometry args={[0.25, 0.12, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-2.675, 0, 0]} castShadow>
          <boxGeometry args={[0.25, 0.12, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* L - Third letter */}
        <mesh position={[-2.0, 0.5, 0]} castShadow>
          <boxGeometry args={[0.12, 1.0, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-1.8, 0, 0]} castShadow>
          <boxGeometry args={[0.25, 0.12, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* U - Fourth letter */}
        <mesh position={[-1.3, 0.6, 0]} castShadow>
          <boxGeometry args={[0.12, 0.8, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-1.05, 0.6, 0]} castShadow>
          <boxGeometry args={[0.12, 0.8, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-1.175, 0.12, 0]} castShadow>
          <boxGeometry args={[0.25, 0.12, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* T - Fifth letter */}
        <mesh position={[-0.5, 0.5, 0]} castShadow>
          <boxGeometry args={[0.12, 1.0, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-0.5, 1.0, 0]} castShadow>
          <boxGeometry args={[0.35, 0.12, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* I - Sixth letter */}
        <mesh position={[0.1, 0.5, 0]} castShadow>
          <boxGeometry args={[0.12, 1.0, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[0.1, 1.0, 0]} castShadow>
          <boxGeometry args={[0.2, 0.12, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[0.1, 0, 0]} castShadow>
          <boxGeometry args={[0.2, 0.12, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* O - Seventh letter */}
        <mesh position={[0.7, 0.5, 0]} castShadow>
          <boxGeometry args={[0.12, 1.0, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[0.95, 0.5, 0]} castShadow>
          <boxGeometry args={[0.12, 1.0, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[0.825, 1.0, 0]} castShadow>
          <boxGeometry args={[0.25, 0.12, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[0.825, 0, 0]} castShadow>
          <boxGeometry args={[0.25, 0.12, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* N - Eighth letter */}
        <mesh position={[1.4, 0.5, 0]} castShadow>
          <boxGeometry args={[0.12, 1.0, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[1.65, 0.5, 0]} castShadow>
          <boxGeometry args={[0.12, 1.0, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[1.525, 0.7, 0]} rotation={[0, 0, 0.4]} castShadow>
          <boxGeometry args={[0.3, 0.12, 0.15]} />
          <meshStandardMaterial color="#3182ce" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* Decorative lights around the name - repositioned for wider pillars */}
        <mesh position={[-6, 3, 0]} castShadow>
          <sphereGeometry args={[0.1]} />
          <meshStandardMaterial color="#ffd700" emissive="#ffd700" emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[6, 3, 0]} castShadow>
          <sphereGeometry args={[0.1]} />
          <meshStandardMaterial color="#ffd700" emissive="#ffd700" emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[-6, -0.5, 0]} castShadow>
          <sphereGeometry args={[0.1]} />
          <meshStandardMaterial color="#ffd700" emissive="#ffd700" emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[6, -0.5, 0]} castShadow>
          <sphereGeometry args={[0.1]} />
          <meshStandardMaterial color="#ffd700" emissive="#ffd700" emissiveIntensity={0.5} />
        </mesh>
      </group>

      {/* LUXURY COLONY SECTION */}
      
      {/* Main Colony Road Network - Improved layout */}
      <group>
        {/* Main Boulevard - North-South - wider for better navigation */}
        <mesh position={[0, -0.05, 0]} receiveShadow>
          <boxGeometry args={[10, 0.1, 120]} />
          <meshStandardMaterial color="#2d2d2d" roughness={0.8} />
        </mesh>
        
        {/* East-West Boulevard - wider */}
        <mesh position={[0, -0.05, 0]} receiveShadow>
          <boxGeometry args={[120, 0.1, 10]} />
          <meshStandardMaterial color="#2d2d2d" roughness={0.8} />
        </mesh>
        
        {/* Road to Name Monument - improved connection */}
        <mesh position={[0, -0.05, 5]} receiveShadow>
          <boxGeometry args={[8, 0.1, 10]} />
          <meshStandardMaterial color="#2d2d2d" roughness={0.8} />
        </mesh>
        
        {/* Road to Villa 1 - repositioned to avoid overlap */}
        <mesh position={[25, -0.05, 15]} receiveShadow>
          <boxGeometry args={[15, 0.1, 6]} />
          <meshStandardMaterial color="#2d2d2d" roughness={0.8} />
        </mesh>
        
        {/* Road to Villa 2 - improved path */}
        <mesh position={[-30, -0.05, -10]} receiveShadow>
          <boxGeometry args={[15, 0.1, 6]} />
          <meshStandardMaterial color="#2d2d2d" roughness={0.8} />
        </mesh>
        
        {/* Road to Villa 3 - repositioned */}
        <mesh position={[15, -0.05, -25]} receiveShadow>
          <boxGeometry args={[6, 0.1, 15]} />
          <meshStandardMaterial color="#2d2d2d" roughness={0.8} />
        </mesh>
        
        {/* Road to Villa 4 - improved connection */}
        <mesh position={[-25, -0.05, 20]} receiveShadow>
          <boxGeometry args={[6, 0.1, 15]} />
          <meshStandardMaterial color="#2d2d2d" roughness={0.8} />
        </mesh>
        
        {/* Road to Villa 5 - repositioned */}
        <mesh position={[35, -0.05, -25]} receiveShadow>
          <boxGeometry args={[15, 0.1, 6]} />
          <meshStandardMaterial color="#2d2d2d" roughness={0.8} />
        </mesh>
        
        {/* Yellow road markings - adjusted for wider roads */}
        <mesh position={[0, -0.04, 0]} receiveShadow>
          <boxGeometry args={[0.3, 0.02, 120]} />
          <meshStandardMaterial color="#ffff00" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.04, 0]} receiveShadow>
          <boxGeometry args={[120, 0.02, 0.3]} />
          <meshStandardMaterial color="#ffff00" roughness={0.6} />
        </mesh>
      </group>

      {/* LUXURY MANSION COLONY - Repositioned to prevent overlap */}
      
      {/* Mansion Villa 1 - Grand Estate - adjusted position */}
      <group position={[30, 0, 15]}>
        {/* Estate grounds - reduced size to prevent road overlap */}
        <mesh position={[0, -0.3, 0]} receiveShadow>
          <cylinderGeometry args={[12, 12, 0.6]} />
          <meshStandardMaterial color="#8fbc8f" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.05, 0]} receiveShadow>
          <cylinderGeometry args={[10, 10, 0.1]} />
          <meshStandardMaterial color="#daa520" roughness={0.9} />
        </mesh>
        
        {/* Main mansion */}
        <mesh position={[0, 2.5, 0]} castShadow>
          <boxGeometry args={[10, 5, 15]} />
          <meshStandardMaterial color="#f5f5dc" roughness={0.6} />
        </mesh>
        <mesh position={[0, 5.5, 0]} castShadow>
          <coneGeometry args={[8, 3]} />
          <meshStandardMaterial color="#8b4513" roughness={0.8} />
        </mesh>
        
        {/* Guest house */}
        <mesh position={[-12, 1.5, 8]} castShadow>
          <boxGeometry args={[6, 3, 8]} />
          <meshStandardMaterial color="#f0e68c" roughness={0.5} />
        </mesh>
        <mesh position={[-12, 3.2, 8]} castShadow>
          <coneGeometry args={[4, 1.5]} />
          <meshStandardMaterial color="#8b4513" roughness={0.8} />
        </mesh>
        
        {/* Swimming pool */}
        <mesh position={[8, 0.1, -5]} receiveShadow>
          <boxGeometry args={[8, 0.2, 12]} />
          <meshStandardMaterial color="#4169e1" transparent opacity={0.8} />
        </mesh>
        
        {/* Tennis court */}
        <mesh position={[-8, 0.05, -8]} receiveShadow>
          <boxGeometry args={[12, 0.1, 18]} />
          <meshStandardMaterial color="#228b22" roughness={0.9} />
        </mesh>
        
        {/* Gate entrance - moved away from main road */}
        <>
          <mesh position={[12, 2, -3]} castShadow>
            <boxGeometry args={[1, 4, 0.5]} />
            <meshStandardMaterial color="#8b4513" roughness={0.7} />
          </mesh>
          <mesh position={[12, 2, 3]} castShadow>
            <boxGeometry args={[1, 4, 0.5]} />
            <meshStandardMaterial color="#8b4513" roughness={0.7} />
          </mesh>
        </>
      </group>

      {/* Mansion Villa 2 - Royal Palace - repositioned */}
      <group position={[-35, 0, -10]}>
        {/* Palace grounds - adjusted to not overlap with roads */}
        <mesh position={[0, -0.4, 0]} receiveShadow>
          <boxGeometry args={[20, 0.8, 25]} />
          <meshStandardMaterial color="#556b2f" roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.1, 0]} receiveShadow>
          <boxGeometry args={[18, 0.2, 22]} />
          <meshStandardMaterial color="#696969" roughness={0.8} />
        </mesh>
        
        {/* Central palace */}
        <mesh position={[0, 4, 0]} castShadow>
          <boxGeometry args={[12, 8, 18]} />
          <meshStandardMaterial color="#daa520" roughness={0.5} />
        </mesh>
        
        {/* Palace towers */}
        <mesh position={[-6, 6, -8]} castShadow>
          <cylinderGeometry args={[2, 2, 12]} />
          <meshStandardMaterial color="#cd853f" roughness={0.6} />
        </mesh>
        <mesh position={[6, 6, -8]} castShadow>
          <cylinderGeometry args={[2, 2, 12]} />
          <meshStandardMaterial color="#cd853f" roughness={0.6} />
        </mesh>
        <mesh position={[-6, 12.5, -8]} castShadow>
          <coneGeometry args={[2.5, 4]} />
          <meshStandardMaterial color="#696969" roughness={0.8} />
        </mesh>
        <mesh position={[6, 12.5, -8]} castShadow>
          <coneGeometry args={[2.5, 4]} />
          <meshStandardMaterial color="#696969" roughness={0.8} />
        </mesh>
        
        {/* Side wings */}
        <mesh position={[-10, 2, 5]} castShadow>
          <boxGeometry args={[6, 4, 12]} />
          <meshStandardMaterial color="#f0e68c" roughness={0.4} />
        </mesh>
        <mesh position={[10, 2, 5]} castShadow>
          <boxGeometry args={[6, 4, 12]} />
          <meshStandardMaterial color="#f0e68c" roughness={0.4} />
        </mesh>
        
        {/* Fountain courtyard */}
        <mesh position={[0, 1.5, 12]} castShadow>
          <cylinderGeometry args={[3, 3, 3]} />
          <meshStandardMaterial color="#708090" roughness={0.4} />
        </mesh>
        <mesh position={[0, 3.5, 12]} castShadow>
          <sphereGeometry args={[1]} />
          <meshStandardMaterial color="#4682b4" transparent opacity={0.7} />
        </mesh>
      </group>

      {/* Mansion Villa 3 - Modern Luxury */}
      <group position={[15, 0, -35]}>
        {/* Modern platform */}
        <mesh position={[0, -0.2, 0]} receiveShadow>
          <boxGeometry args={[20, 0.4, 18]} />
          <meshStandardMaterial color="#708090" roughness={0.4} metalness={0.2} />
        </mesh>
        
        {/* Main modern house */}
        <mesh position={[0, 3, 0]} castShadow>
          <boxGeometry args={[15, 6, 10]} />
          <meshStandardMaterial color="#ffffff" roughness={0.3} metalness={0.1} />
        </mesh>
        
        {/* Glass sections */}
        <mesh position={[0, 3, 5.1]} castShadow>
          <boxGeometry args={[12, 5, 0.2]} />
          <meshStandardMaterial color="#87ceeb" transparent opacity={0.6} />
        </mesh>
        
        {/* Upper level */}
        <mesh position={[3, 5.5, 0]} castShadow>
          <boxGeometry args={[8, 3, 8]} />
          <meshStandardMaterial color="#f8f8ff" roughness={0.3} />
        </mesh>
        
        {/* Infinity pool */}
        <mesh position={[0, 0.1, 12]} receiveShadow>
          <boxGeometry args={[12, 0.2, 6]} />
          <meshStandardMaterial color="#4169e1" transparent opacity={0.8} />
        </mesh>
        
        {/* Garage */}
        <mesh position={[-8, 1.5, -6]} castShadow>
          <boxGeometry args={[6, 3, 8]} />
          <meshStandardMaterial color="#dcdcdc" roughness={0.4} />
        </mesh>
      </group>

      {/* Mansion Villa 4 - Mediterranean Estate */}
      <group position={[-25, 0, 30]}>
        {/* Terraced gardens */}
        <mesh position={[0, -0.3, 0]} receiveShadow>
          <cylinderGeometry args={[18, 18, 0.6]} />
          <meshStandardMaterial color="#9acd32" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.1, 0]} receiveShadow>
          <cylinderGeometry args={[16, 16, 0.2]} />
          <meshStandardMaterial color="#8fbc8f" roughness={0.9} />
        </mesh>
        
        {/* Main villa */}
        <mesh position={[0, 2.5, 0]} castShadow>
          <boxGeometry args={[16, 5, 12]} />
          <meshStandardMaterial color="#deb887" roughness={0.6} />
        </mesh>
        <mesh position={[0, 5.2, 0]} castShadow>
          <cylinderGeometry args={[10, 10, 1.5]} />
          <meshStandardMaterial color="#bc8f8f" roughness={0.8} />
        </mesh>
        
        {/* Villa wings */}
        <mesh position={[-10, 1.8, 4]} castShadow>
          <boxGeometry args={[6, 3.5, 8]} />
          <meshStandardMaterial color="#f5deb3" roughness={0.5} />
        </mesh>
        <mesh position={[10, 1.8, 4]} castShadow>
          <boxGeometry args={[6, 3.5, 8]} />
          <meshStandardMaterial color="#f5deb3" roughness={0.5} />
        </mesh>
        
        {/* Vineyard */}
        <mesh position={[0, 0.05, -12]} receiveShadow>
          <boxGeometry args={[20, 0.1, 8]} />
          <meshStandardMaterial color="#228b22" roughness={0.9} />
        </mesh>
        
        {/* Olive grove */}
        <mesh position={[-12, 0.05, -8]} receiveShadow>
          <boxGeometry args={[8, 0.1, 12]} />
          <meshStandardMaterial color="#556b2f" roughness={0.8} />
        </mesh>
      </group>

      {/* Mansion Villa 5 - Ultra Modern Penthouse */}
      <group position={[45, 0, -25]}>
        {/* Ultra-modern base */}
        <mesh position={[0, -0.5, 0]} receiveShadow>
          <boxGeometry args={[25, 1, 20]} />
          <meshStandardMaterial color="#2f4f4f" roughness={0.3} metalness={0.4} />
        </mesh>
        
        {/* Main structure */}
        <mesh position={[0, 5, 0]} castShadow>
          <boxGeometry args={[18, 10, 14]} />
          <meshStandardMaterial color="#2f4f4f" roughness={0.2} metalness={0.3} />
        </mesh>
        
        {/* Glass elevator */}
        <mesh position={[8, 5, 0]} castShadow>
          <cylinderGeometry args={[1.5, 1.5, 10]} />
          <meshStandardMaterial color="#87ceeb" transparent opacity={0.4} />
        </mesh>
        
        {/* Rooftop terrace */}
        <mesh position={[0, 10.5, 0]} castShadow>
          <boxGeometry args={[16, 1, 12]} />
          <meshStandardMaterial color="#696969" roughness={0.3} />
        </mesh>
        
        {/* Helipad */}
        <mesh position={[0, 11.2, -5]} castShadow>
          <cylinderGeometry args={[4, 4, 0.2]} />
          <meshStandardMaterial color="#ffff00" roughness={0.1} />
        </mesh>
        
        {/* Infinity pool on roof */}
        <mesh position={[0, 11, 5]} receiveShadow>
          <boxGeometry args={[14, 0.4, 6]} />
          <meshStandardMaterial color="#0000cd" transparent opacity={0.8} />
        </mesh>
      </group>

      {/* Additional Luxury Homes - repositioned to avoid overlap */}
      
      {/* Luxury Home 6 - moved further out */}
      <group position={[52, 0, 12]}>
        <mesh position={[0, -0.2, 0]} receiveShadow>
          <boxGeometry args={[10, 0.4, 10]} />
          <meshStandardMaterial color="#8fbc8f" roughness={0.8} />
        </mesh>
        <mesh position={[0, 2, 0]} castShadow>
          <boxGeometry args={[7, 4, 8]} />
          <meshStandardMaterial color="#daa520" roughness={0.6} />
        </mesh>
        <mesh position={[0, 4.5, 0]} castShadow>
          <coneGeometry args={[5, 2]} />
          <meshStandardMaterial color="#8b4513" roughness={0.8} />
        </mesh>
      </group>

      {/* Luxury Home 7 - repositioned */}
      <group position={[-52, 0, 8]}>
        <mesh position={[0, -0.2, 0]} receiveShadow>
          <boxGeometry args={[8, 0.4, 8]} />
          <meshStandardMaterial color="#9acd32" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.8, 0]} castShadow>
          <boxGeometry args={[6, 3.5, 7]} />
          <meshStandardMaterial color="#f5f5dc" roughness={0.6} />
        </mesh>
        <mesh position={[0, 4, 0]} castShadow>
          <coneGeometry args={[4, 1.5]} />
          <meshStandardMaterial color="#696969" roughness={0.8} />
        </mesh>
      </group>

      {/* Luxury Home 8 - repositioned */}
      <group position={[28, 0, 42]}>
        <mesh position={[0, -0.15, 0]} receiveShadow>
          <boxGeometry args={[9, 0.3, 9]} />
          <meshStandardMaterial color="#8fbc8f" roughness={0.8} />
        </mesh>
        <mesh position={[0, 2.2, 0]} castShadow>
          <boxGeometry args={[7, 4.5, 8]} />
          <meshStandardMaterial color="#ffffff" roughness={0.3} metalness={0.1} />
        </mesh>
        <mesh position={[0, 5, 0]} castShadow>
          <boxGeometry args={[5, 1, 6]} />
          <meshStandardMaterial color="#696969" roughness={0.3} />
        </mesh>
      </group>

      {/* Colony Infrastructure - repositioned away from roads */}
      
      {/* Street lights along main roads */}
      <group>
        <mesh position={[6, 3, 22]} castShadow>
          <cylinderGeometry args={[0.1, 0.1, 6]} />
          <meshStandardMaterial color="#2d2d2d" roughness={0.7} />
        </mesh>
        <mesh position={[6, 6.2, 22]} castShadow>
          <sphereGeometry args={[0.3]} />
          <meshStandardMaterial color="#ffff00" emissive="#ffff00" emissiveIntensity={0.2} />
        </mesh>
        
        <mesh position={[-6, 3, -22]} castShadow>
          <cylinderGeometry args={[0.1, 0.1, 6]} />
          <meshStandardMaterial color="#2d2d2d" roughness={0.7} />
        </mesh>
        <mesh position={[-6, 6.2, -22]} castShadow>
          <sphereGeometry args={[0.3]} />
          <meshStandardMaterial color="#ffff00" emissive="#ffff00" emissiveIntensity={0.2} />
        </mesh>
        
        <mesh position={[22, 3, 6]} castShadow>
          <cylinderGeometry args={[0.1, 0.1, 6]} />
          <meshStandardMaterial color="#2d2d2d" roughness={0.7} />
        </mesh>
        <mesh position={[22, 6.2, 6]} castShadow>
          <sphereGeometry args={[0.3]} />
          <meshStandardMaterial color="#ffff00" emissive="#ffff00" emissiveIntensity={0.2} />
        </mesh>
      </group>

      {/* Colony entrance gate - repositioned for better access */}
      <group position={[0, 0, -60]}>
        <mesh position={[-2.5, 3, 0]} castShadow>
          <boxGeometry args={[1, 6, 2]} />
          <meshStandardMaterial color="#8b4513" roughness={0.7} />
        </mesh>
        <mesh position={[2.5, 3, 0]} castShadow>
          <boxGeometry args={[1, 6, 2]} />
          <meshStandardMaterial color="#8b4513" roughness={0.7} />
        </mesh>
        <mesh position={[0, 5, 0]} castShadow>
          <boxGeometry args={[6, 1, 2]} />
          <meshStandardMaterial color="#8b4513" roughness={0.7} />
        </mesh>
      </group>
    </>
  )
}

function Speed() {
  const [isLoading, setIsLoading] = useState(true)
  const [loadingProgress, setLoadingProgress] = useState(0)
  const [showCanvas, setShowCanvas] = useState(false)

  useEffect(() => {
    // Sync loading state with car component
    const loadingInterval = setInterval(() => {
      setLoadingProgress(prev => {
        const newProgress = prev + Math.random() * 12 + 3
        
        if (newProgress >= 100) {
          clearInterval(loadingInterval)
          // Show canvas first, then hide loading with delay
          setShowCanvas(true)
          setTimeout(() => setIsLoading(false), 800)
          return 100
        }
        
        return newProgress
      })
    }, 80)

    return () => clearInterval(loadingInterval)
  }, [])

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      {/* 3D Canvas - Simplified without VR */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: 1,
        opacity: showCanvas ? 1 : 0,
        transition: 'opacity 0.8s ease-in-out',
        pointerEvents: isLoading ? 'none' : 'auto'
      }}>
        <Canvas 
          camera={{ position: [0, 4, 8], fov: 65 }} 
          shadows
          gl={{ 
            antialias: true,
            alpha: false,
            powerPreference: "high-performance"
          }}
          onCreated={({ gl }) => {
            gl.setPixelRatio(Math.min(window.devicePixelRatio, 2))
          }}
        >
          {/* Lighting optimized for performance */}
          <ambientLight intensity={0.4} />
          <directionalLight 
            position={[15, 15, 10]} 
            intensity={1.0} 
            castShadow 
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-far={50}
            shadow-camera-left={-20}
            shadow-camera-right={20}
            shadow-camera-top={20}
            shadow-camera-bottom={-20}
          />
          <pointLight position={[0, 5, 0]} intensity={0.3} />
          <Environment preset="sunset" />
          
          {/* Orbital Controls */}
          <OrbitControls
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            minDistance={5}
            maxDistance={50}
            minPolarAngle={0}
            maxPolarAngle={Math.PI / 2}
            target={[0, 0, 0]}
          />
          
          <RealisticCar position={[0, 0, 0]} />
          <Obstacles />
          
          {/* Human Model */}
          <HumanModel position={[10, 0, 10]} />
          
          {/* Ground */}
          <mesh position={[0, -1, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[300, 300]} />
            <meshStandardMaterial 
              color="#1a4d1a" 
              roughness={0.9}
              metalness={0.05}
            />
          </mesh>
        </Canvas>
      </div>

      {/* Smooth Loading Screen - Higher Z-index */}
      {isLoading && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 50%, #60a5fa 100%)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 9999,
          color: 'white',
          fontFamily: 'Arial, sans-serif',
          opacity: loadingProgress >= 100 ? 0 : 1,
          visibility: loadingProgress >= 100 ? 'hidden' : 'visible',
          transition: 'opacity 0.8s ease-out, visibility 0.8s ease-out',
          pointerEvents: 'auto'
        }}>
          {/* Loading Title */}
          <h1 style={{
            fontSize: '3rem',
            fontWeight: 'bold',
            marginBottom: '2rem',
            textAlign: 'center',
            textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
            animation: 'pulse 2s infinite',
            transform: 'translateZ(0)' // Hardware acceleration
          }}>
            🚗 Car Simulation Loading
          </h1>
          
          {/* Loading Progress Bar */}
          <div style={{
            width: '400px',
            height: '20px',
            backgroundColor: 'rgba(255,255,255,0.2)',
            borderRadius: '10px',
            overflow: 'hidden',
            marginBottom: '1rem',
            border: '2px solid rgba(255,255,255,0.3)',
            transform: 'translateZ(0)' // Hardware acceleration
          }}>
            <div style={{
              width: `${Math.min(loadingProgress, 100)}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #10b981 0%, #34d399 50%, #6ee7b7 100%)',
              borderRadius: '8px',
              transition: 'width 0.3s ease-out',
              boxShadow: '0 0 10px rgba(16, 185, 129, 0.5)',
              transform: 'translateZ(0)' // Hardware acceleration
            }} />
          </div>
          
          {/* Loading Percentage */}
          <div style={{
            fontSize: '1.5rem',
            fontWeight: 'bold',
            marginBottom: '2rem',
            textShadow: '1px 1px 2px rgba(0,0,0,0.3)',
            transform: 'translateZ(0)' // Hardware acceleration
          }}>
            {Math.round(loadingProgress)}%
          </div>
          
          {/* Loading Status Text */}
          <div style={{
            fontSize: '1.1rem',
            textAlign: 'center',
            opacity: 0.8,
            maxWidth: '500px',
            lineHeight: '1.5',
            transform: 'translateZ(0)' // Hardware acceleration
          }}>
            {loadingProgress < 30 && "Initializing 3D Environment..."}
            {loadingProgress >= 30 && loadingProgress < 60 && "Loading Car Physics..."}
            {loadingProgress >= 60 && loadingProgress < 90 && "Setting up Luxury Colony..."}
            {loadingProgress >= 90 && loadingProgress < 100 && "Preparing Car Drop..."}
            {loadingProgress >= 100 && "Ready! Car incoming from sky..."}
          </div>
          
          {/* Loading Animation */}
          <div style={{
            marginTop: '2rem',
            display: 'flex',
            gap: '10px',
            transform: 'translateZ(0)' // Hardware acceleration
          }}>
            {[0, 1, 2].map(i => (
              <div
                key={i}
                style={{
                  width: '12px',
                  height: '12px',
                  backgroundColor: 'white',
                  borderRadius: '50%',
                  animation: `bounce 1.4s ease-in-out ${i * 0.16}s infinite both`,
                  transform: 'translateZ(0)' // Hardware acceleration
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Enhanced Instructions - Simplified without VR */}
      {!isLoading && showCanvas && (
        <div style={{
          position: 'fixed',
          top: '10px',
          left: '10px',
          color: 'white',
          fontFamily: 'Arial',
          fontSize: '14px',
          zIndex: 100,
          backgroundColor: 'rgba(0,0,0,0.8)',
          padding: '15px',
          borderRadius: '8px',
          border: '2px solid #1e40af',
          backdropFilter: 'blur(5px)',
          opacity: 0,
          animation: 'fadeIn 1s ease-in 1s forwards',
          transform: 'translateZ(0)', // Hardware acceleration
          pointerEvents: 'none'
        }}>
          <div>🚗 <strong>Modern Hatchback Car:</strong></div>
          <div>W: Forward Acceleration</div>
          <div>S: Brake/Reverse (Smart Control)</div>
          <div>A/D: Steer Left/Right</div>
          <div>Q/E: Drift Left/Right</div>
          <div style={{marginTop: '5px', fontSize: '12px', color: '#aaa'}}>
            Mouse: Orbital camera control • Walking human • Realistic physics
          </div>
        </div>
      )}
      
      {/* Enhanced CSS animations with better performance */}
      <style jsx>{`
        @keyframes pulse {
          0%, 100% { 
            opacity: 1; 
            transform: translateZ(0) scale(1);
          }
          50% { 
            opacity: 0.7; 
            transform: translateZ(0) scale(1.02);
          }
        }
        
        @keyframes bounce {
          0%, 80%, 100% { 
            transform: translateZ(0) scale(0); 
            opacity: 0.6;
          }
          40% { 
            transform: translateZ(0) scale(1); 
            opacity: 1;
          }
        }
        
        @keyframes fadeIn {
          from { 
            opacity: 0; 
            transform: translateZ(0) translateY(-10px);
          }
          to { 
            opacity: 1; 
            transform: translateZ(0) translateY(0);
          }
        }
        
        /* Prevent flickering and improve performance */
        * {
          -webkit-backface-visibility: hidden;
          backface-visibility: hidden;
          -webkit-transform-style: preserve-3d;
          transform-style: preserve-3d;
        }
        
        /* Smooth transitions for all elements */
        div, canvas {
          will-change: opacity, transform;
        }
      `}</style>
    </div>
  )
}

export default Speed
