"use client"

import React from "react"

import { useEffect, useRef, useState, useCallback } from "react"

interface CharState {
  char: string
  x: number
  y: number
  offsetX: number
  offsetY: number
  brightness: number
  grabbed: boolean
  grabOffsetX: number
  grabOffsetY: number
  velocity: { x: number; y: number }
}

export default function AsciiDonut() {
  const [mounted, setMounted] = useState(false)
  const [chars, setChars] = useState<CharState[]>([])
  const [mousePos, setMousePos] = useState({ x: -1000, y: -1000 })
  const [isDragging, setIsDragging] = useState(false)
  const [grabPoint, setGrabPoint] = useState({ x: 0, y: 0 })
  const containerRef = useRef<HTMLDivElement>(null)
  const angleARef = useRef(0)
  const angleBRef = useRef(0)
  const animationRef = useRef<number>(0)
  const charsRef = useRef<CharState[]>([])
  const grabbedCharsRef = useRef<Set<number>>(new Set())

  const width = 70
  const height = 35
  const charWidth = 10
  const charHeight = 16

  const luminanceChars = ".,-~:;=!*#$@"

  const renderDonut = useCallback(() => {
    const output: string[] = new Array(width * height).fill(" ")
    const zbuffer: number[] = new Array(width * height).fill(0)
    const brightnessBuffer: number[] = new Array(width * height).fill(0)

    const A = angleARef.current
    const B = angleBRef.current

    const cosA = Math.cos(A)
    const sinA = Math.sin(A)
    const cosB = Math.cos(B)
    const sinB = Math.sin(B)

    const R1 = 1
    const R2 = 2
    const K2 = 5
    const K1 = (width * K2 * 3) / (8 * (R1 + R2))

    for (let theta = 0; theta < 6.28; theta += 0.07) {
      const cosTheta = Math.cos(theta)
      const sinTheta = Math.sin(theta)

      for (let phi = 0; phi < 6.28; phi += 0.02) {
        const cosPhi = Math.cos(phi)
        const sinPhi = Math.sin(phi)

        const circleX = R2 + R1 * cosTheta
        const circleY = R1 * sinTheta

        const x = circleX * (cosB * cosPhi + sinA * sinB * sinPhi) - circleY * cosA * sinB
        const y = circleX * (sinB * cosPhi - sinA * cosB * sinPhi) + circleY * cosA * cosB
        const z = K2 + cosA * circleX * sinPhi + circleY * sinA
        const ooz = 1 / z

        const xp = Math.floor(width / 2 + K1 * ooz * x)
        const yp = Math.floor(height / 2 - K1 * ooz * y * 0.5)

        const L =
          cosPhi * cosTheta * sinB -
          cosA * cosTheta * sinPhi -
          sinA * sinTheta +
          cosB * (cosA * sinTheta - cosTheta * sinA * sinPhi)

        if (L > 0) {
          const idx = xp + yp * width
          if (idx >= 0 && idx < width * height && ooz > zbuffer[idx]) {
            zbuffer[idx] = ooz
            const luminanceIndex = Math.floor(L * 8)
            output[idx] = luminanceChars[Math.min(luminanceIndex, luminanceChars.length - 1)]
            brightnessBuffer[idx] = L
          }
        }
      }
    }

    const newChars: CharState[] = []
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = x + y * width
        const char = output[idx]
        if (char !== " ") {
          newChars.push({
            char,
            x: x * charWidth,
            y: y * charHeight,
            offsetX: 0,
            offsetY: 0,
            brightness: brightnessBuffer[idx],
            grabbed: false,
            grabOffsetX: 0,
            grabOffsetY: 0,
            velocity: { x: 0, y: 0 },
          })
        }
      }
    }

    return newChars
  }, [])

  const updateAnimation = useCallback(() => {
    angleARef.current += 0.03
    angleBRef.current += 0.015

    const newChars = renderDonut()
    const prevChars = charsRef.current

    const updatedChars = newChars.map((char, index) => {
      const screenX = char.x + 40
      const screenY = char.y + 40
      const dx = mousePos.x - screenX
      const dy = mousePos.y - screenY
      const dist = Math.sqrt(dx * dx + dy * dy)

      // Find previous state for this approximate position
      const prevChar = prevChars.find(
        (p) => Math.abs(p.x - char.x) < charWidth && Math.abs(p.y - char.y) < charHeight
      )

      let currentOffsetX = prevChar?.offsetX || 0
      let currentOffsetY = prevChar?.offsetY || 0
      let velocity = prevChar?.velocity || { x: 0, y: 0 }
      let grabbed = prevChar?.grabbed || false
      let grabOffsetX = prevChar?.grabOffsetX || 0
      let grabOffsetY = prevChar?.grabOffsetY || 0

      const grabRadius = 60
      const hoverRadius = 100

      if (isDragging) {
        // Calculate distance from original grab point
        const grabDx = grabPoint.x - screenX
        const grabDy = grabPoint.y - screenY
        const grabDist = Math.sqrt(grabDx * grabDx + grabDy * grabDy)

        if (grabDist < grabRadius || grabbedCharsRef.current.has(index)) {
          // Mark as grabbed
          if (grabDist < grabRadius) {
            grabbedCharsRef.current.add(index)
          }
          grabbed = true

          // Pull toward current mouse position with elastic effect
          const pullStrength = Math.max(0, 1 - grabDist / (grabRadius * 2))
          const targetX = (mousePos.x - screenX) * pullStrength * 0.9
          const targetY = (mousePos.y - screenY) * pullStrength * 0.9

          // Add some wobble/jiggle for organic feel
          const wobble = Math.sin(Date.now() * 0.01 + index) * 2 * pullStrength

          grabOffsetX = targetX + wobble
          grabOffsetY = targetY + wobble * 0.7

          currentOffsetX = grabOffsetX
          currentOffsetY = grabOffsetY
        } else if (dist < hoverRadius) {
          // Normal hover repulsion for non-grabbed chars
          const force = (1 - dist / hoverRadius) * 15
          const angle = Math.atan2(dy, dx)
          const targetOffsetX = -Math.cos(angle) * force + (Math.random() - 0.5) * force * 0.3
          const targetOffsetY = -Math.sin(angle) * force + (Math.random() - 0.5) * force * 0.3
          currentOffsetX = currentOffsetX + (targetOffsetX - currentOffsetX) * 0.2
          currentOffsetY = currentOffsetY + (targetOffsetY - currentOffsetY) * 0.2
        } else {
          // Spring back
          currentOffsetX *= 0.85
          currentOffsetY *= 0.85
        }
      } else {
        // Not dragging - handle release physics
        if (grabbed || Math.abs(grabOffsetX) > 1 || Math.abs(grabOffsetY) > 1) {
          // Released from grab - apply spring physics with bounce
          const springStrength = 0.15
          const damping = 0.75
          const bounceFactor = 0.3

          // Spring force toward origin
          velocity.x += -currentOffsetX * springStrength
          velocity.y += -currentOffsetY * springStrength

          // Apply damping
          velocity.x *= damping
          velocity.y *= damping

          // Add bounce effect when crossing zero
          if (Math.abs(currentOffsetX) < 5 && Math.abs(velocity.x) > 0.5) {
            velocity.x *= -bounceFactor
          }
          if (Math.abs(currentOffsetY) < 5 && Math.abs(velocity.y) > 0.5) {
            velocity.y *= -bounceFactor
          }

          currentOffsetX += velocity.x
          currentOffsetY += velocity.y

          // Settle down
          if (Math.abs(currentOffsetX) < 0.5 && Math.abs(velocity.x) < 0.1) {
            currentOffsetX = 0
            velocity.x = 0
          }
          if (Math.abs(currentOffsetY) < 0.5 && Math.abs(velocity.y) < 0.1) {
            currentOffsetY = 0
            velocity.y = 0
          }

          grabbed = false
          grabOffsetX *= 0.9
          grabOffsetY *= 0.9
        } else if (dist < hoverRadius) {
          // Normal hover repulsion
          const force = (1 - dist / hoverRadius) * 25
          const angle = Math.atan2(dy, dx)
          const targetOffsetX = -Math.cos(angle) * force + (Math.random() - 0.5) * force * 0.5
          const targetOffsetY = -Math.sin(angle) * force + (Math.random() - 0.5) * force * 0.5
          currentOffsetX = currentOffsetX + (targetOffsetX - currentOffsetX) * 0.25
          currentOffsetY = currentOffsetY + (targetOffsetY - currentOffsetY) * 0.25
        } else {
          // Gentle spring back
          currentOffsetX *= 0.9
          currentOffsetY *= 0.9
        }
      }

      return {
        ...char,
        offsetX: currentOffsetX,
        offsetY: currentOffsetY,
        grabbed,
        grabOffsetX,
        grabOffsetY,
        velocity,
      }
    })

    charsRef.current = updatedChars
    setChars(updatedChars)

    animationRef.current = requestAnimationFrame(updateAnimation)
  }, [mousePos, isDragging, grabPoint, renderDonut])

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    animationRef.current = requestAnimationFrame(updateAnimation)
    return () => cancelAnimationFrame(animationRef.current)
  }, [mounted, updateAnimation])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect()
      setMousePos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      })
    }
  }, [])

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect()
        const x = e.clientX - rect.left
        const y = e.clientY - rect.top
        setGrabPoint({ x, y })
        setIsDragging(true)
        grabbedCharsRef.current.clear()
      }
    },
    []
  )

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
    grabbedCharsRef.current.clear()
  }, [])

  const handleMouseLeave = useCallback(() => {
    setMousePos({ x: -1000, y: -1000 })
    setIsDragging(false)
    grabbedCharsRef.current.clear()
  }, [])

  if (!mounted) {
    return (
      <main className="min-h-screen bg-neutral-950 flex items-center justify-center overflow-hidden">
        <div className="text-neutral-600 font-mono text-sm">Loading...</div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-neutral-950 flex items-center justify-center overflow-hidden">
      <div
        ref={containerRef}
        className="relative select-none"
        style={{
          width: width * charWidth + 80,
          height: height * charHeight + 80,
          cursor: isDragging ? "grabbing" : "grab",
        }}
        onMouseMove={handleMouseMove}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      >
        {/* Ambient glow */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-64 h-64 rounded-full bg-amber-500/5 blur-3xl" />
        </div>

        {/* Mouse glow effect - changes color when dragging */}
        <div
          className="absolute rounded-full pointer-events-none blur-2xl transition-all duration-150"
          style={{
            left: mousePos.x - 80,
            top: mousePos.y - 80,
            width: 160,
            height: 160,
            background: isDragging
              ? "radial-gradient(circle, rgba(239,68,68,0.5) 0%, transparent 70%)"
              : "radial-gradient(circle, rgba(251,146,60,0.4) 0%, transparent 70%)",
            opacity: mousePos.x > 0 ? 1 : 0,
            transform: isDragging ? "scale(1.3)" : "scale(1)",
          }}
        />

        {/* Grab point indicator when dragging */}
        {isDragging && (
          <div
            className="absolute rounded-full pointer-events-none"
            style={{
              left: grabPoint.x - 4,
              top: grabPoint.y - 4,
              width: 8,
              height: 8,
              background: "rgba(239, 68, 68, 0.6)",
              boxShadow: "0 0 20px rgba(239, 68, 68, 0.8)",
            }}
          />
        )}

        {/* ASCII Characters */}
        {chars.map((char, i) => {
          const disturbAmount = Math.sqrt(char.offsetX ** 2 + char.offsetY ** 2)
          const isDisturbed = disturbAmount > 1
          const isGrabbed = char.grabbed || disturbAmount > 20

          // Color based on state
          let hue = 35 + char.brightness * 15
          let saturation = Math.min(100, disturbAmount * 6)
          let lightness = 45 + char.brightness * 35

          if (isGrabbed) {
            hue = 0 // Red when grabbed/stretched
            saturation = Math.min(100, 50 + disturbAmount)
            lightness = Math.min(70, 50 + disturbAmount * 0.3)
          }

          return (
            <span
              key={i}
              className="absolute font-mono text-sm leading-none"
              style={{
                left: char.x + char.offsetX + 40,
                top: char.y + char.offsetY + 40,
                color: isDisturbed
                  ? `hsl(${hue}, ${saturation}%, ${lightness}%)`
                  : `hsl(40, 5%, ${35 + char.brightness * 35}%)`,
                textShadow: isGrabbed
                  ? `0 0 ${8 + disturbAmount * 0.3}px hsl(${hue}, 100%, 60%)`
                  : isDisturbed
                    ? `0 0 ${4 + disturbAmount * 0.3}px hsl(${hue}, 100%, 60%)`
                    : "none",
                transform: `rotate(${char.offsetX * 0.3}deg) scale(${1 + disturbAmount * 0.005})`,
                transition: "color 0.05s",
                zIndex: isGrabbed ? 10 : 1,
              }}
            >
              {char.char}
            </span>
          )
        })}

        {/* Instructions */}
        <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 text-neutral-600 text-xs font-mono whitespace-nowrap tracking-wider text-center">
          <span className="block">hover to push</span>
          <span className="block text-neutral-500">click and drag to pull</span>
        </div>
      </div>
    </main>
  )
}
