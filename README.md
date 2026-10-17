# me

A personal portfolio and interactive infinite-canvas archive built with [Next.js 15](https://nextjs.org), Tailwind CSS, TypeScript, Upstash Redis, and Vercel Blob.

## Architecture

- **Landing Page (`/`)**: Minimalist personal overview with portrait and section navigation.
- **Sermons (`/sermons`, `/sermons/[slug]`)**: Editorial reading experience rendered on an infinite canvas with serif typography.
- **Dynamic Canvas (`/[page]`)**: Freeform spatial board (`/grim`, `/spectacle`, `/sinphony`) supporting draggable text, images, and audio tracks.

## Interactive Canvas Controls

| Action | Shortcut / Trigger | Description |
|---|---|---|
| **Toggle Admin Mode** | `Escape` | Prompts for admin password to toggle editing capabilities |
| **Pan Canvas** | `Space + Drag` or `Mouse Wheel` | Move smoothly across the 2D infinite workspace |
| **Create Text** | `Double-Click` | Spawns a new editable text node at mouse position (auto-dates on `/grim`) |
| **Marquee Selection** | `Click + Drag` on background | Selects multiple items within a bounding box |
| **Group Dragging** | Drag any selected item | Moves all items in the selection together with relative offset |
| **Auto-Arrange Grid** | `GRID` button in Admin bar | Snaps and sorts elements into responsive columnar grid |
| **Audio Scrubbing** | Click or drag seek bar | Fluid scrubbable playback with pointer-capture |
| **Media Upload** | `Paste` or `Drag-and-Drop` | Drop images or audio files directly onto canvas |
| **Image Lightbox** | Click any image | Opens high-resolution fullscreen zoom modal |

## Environment Variables

Copy `.env.example` to `.env.local` to configure cloud storage:

```env
ADMIN_TOKEN=naechr
BLOB_READ_WRITE_TOKEN=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
```

When cloud credentials are not supplied, the app automatically falls back to local disk (`canvas-data.json` and `public/uploads/`).

## Scripts

```bash
# Start local development server
npm run dev

# Build for production
npm run build

# Extract remote Redis & Blob state into local canvas-data.json
npm run extract

# Migrate local uploads and canvas state to Vercel Blob & Redis
node --env-file=.env.local scripts/migrate-to-cloud.mjs
```
