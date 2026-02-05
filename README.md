# Interactive 3D ASCII Donut

A mesmerizing 3D ASCII donut renderer with interactive mouse physics, inspired by the classic "donut.c" demo and Mario 64's face-stretching mechanic.

## Features

- **Real-time 3D Rendering**: A continuously rotating torus rendered using ASCII characters based on surface luminance
- **Mouse Hover Effect**: Characters scatter and jitter when the mouse hovers over them, creating a "living" feel
- **Click & Drag Pull**: Grab and stretch parts of the donut like Mario 64's title screen - characters follow your cursor with elastic physics
- **Spring Physics**: Smooth return animations with bounce effects when releasing grabbed characters
- **Dynamic Coloring**: Characters glow amber normally, turn red when stretched, indicating interaction intensity

## How It Works

### The Math

The donut is rendered using parametric equations for a torus:
- Two angles (A and B) control rotation around different axes
- Each point on the torus surface is projected to 2D screen coordinates
- A z-buffer determines which points are visible (front-facing)
- Luminance is calculated based on surface normals to simulate lighting

### Character Set

Characters are chosen based on brightness: `.,-~:;=!*#$@` (dark to bright)

### Physics System

- **Hover**: Characters experience a repulsion force from the cursor
- **Grab**: Clicked characters attach to the cursor with spring dynamics
- **Release**: Characters snap back with configurable spring stiffness and damping

## Controls

| Action | Effect |
|--------|--------|
| Move mouse | Characters scatter away from cursor |
| Click + Drag | Grab and pull characters toward cursor |
| Release | Characters spring back to original position |

## Tech Stack

- Next.js 16 with App Router
- React 19 with hooks
- TypeScript
- Tailwind CSS

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the donut.

## Configuration

Key parameters in the code that can be adjusted:

```typescript
const width = 80          // Character grid width
const height = 40         // Character grid height
const charWidth = 10      // Pixel width per character
const charHeight = 18     // Pixel height per character
const grabRadius = 60     // Radius for grabbing characters
const hoverRadius = 80    // Radius for hover effect
```

## Inspiration

- [donut.c](https://www.a1k0n.net/2011/07/20/donut-math.html) by Andy Sloane
- Super Mario 64 title screen face interaction

## License

MIT
