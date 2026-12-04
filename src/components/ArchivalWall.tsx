"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Draggable, { DraggableData } from "react-draggable";
import { v4 as id } from "uuid";
import { uploadMediaFile } from "@/lib/clientUpload";
import { CHUNK_WIDTH, WALL_HEIGHT, PALETTE, CollageComposer, ChunkElement } from "@/lib/archival/composer";
import { PRNG } from "@/lib/archival/math";
import {
  drawWaveformDiagram,
  drawCelestialDiagram,
  drawMoonPhasesStrip,
  drawTypographyColumn,
  drawLedgerFragment,
  drawArchivalStamp,
  drawRegistrationMarks,
} from "@/lib/archival/diagrams";
import { WallAudio } from "@/lib/archival/audio";

type Type = "text" | "image" | "audio";

interface El {
  id: string;
  type: Type;
  x: number;
  y: number;
  z?: number;
  content: string;
  name?: string;
  cover?: string;
  style?: React.CSSProperties;
  date?: string;
  hidden?: boolean;
}

const authHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem("adminKey") || ""}`,
});

function AudioCard({
  el,
  edit,
  setCover,
  updateName,
}: {
  el: El;
  edit: boolean;
  setCover: (id: string, url: string) => void;
  updateName?: (id: string, name: string) => void;
}) {
  const [play, setPlay] = useState(false);
  const [prog, setProg] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const ref = useRef<HTMLAudioElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!play) return;
    const halt = () => {
      ref.current?.pause();
      setPlay(false);
    };
    window.addEventListener("blur", halt);
    document.addEventListener("visibilitychange", halt);
    return () => {
      window.removeEventListener("blur", halt);
      document.removeEventListener("visibilitychange", halt);
    };
  }, [play]);

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!ref.current) return;
    if (play) {
      ref.current.pause();
    } else {
      ref.current.play();
    }
    setPlay(!play);
  };

  const seekTo = (clientX: number) => {
    if (!barRef.current || !ref.current) return;
    const b = barRef.current.getBoundingClientRect();
    const clampedX = Math.max(0, Math.min(clientX - b.left, b.width));
    const pct = clampedX / (b.width || 1);
    const dur = ref.current.duration || 0;
    ref.current.currentTime = pct * dur;
    setProg(pct * 100);
    setCurrentTime(pct * dur);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    setIsScrubbing(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    seekTo(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing) return;
    e.stopPropagation();
    seekTo(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isScrubbing) {
      e.stopPropagation();
      setIsScrubbing(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
    }
  };

  const formatTime = (sec: number) => {
    if (!sec || isNaN(sec)) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const json = await uploadMediaFile(f);
      if (json.url) setCover(el.id, json.url);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Cover upload failed.");
    }
  };

  return (
    <div
      className={`border border-[#080808] bg-[#E8E3D7] text-[#080808] shadow-[4px_4px_0_rgba(8,8,8,0.85)] flex flex-col ${
        el.cover ? "w-[260px]" : "min-w-[240px] p-2.5 gap-2"
      }`}
    >
      {el.cover && (
        <div className="w-full aspect-square border-b border-[#080808] relative group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={el.cover} alt="" className="w-full h-full object-cover pointer-events-none" />
        </div>
      )}
      <div className={el.cover ? "p-2.5 flex flex-col gap-2" : ""}>
        <div className="flex justify-between items-center gap-1">
          {edit ? (
            <input
              type="text"
              value={el.name || ""}
              placeholder="audio"
              onChange={(e) => updateName?.(el.id, e.target.value)}
              onPointerDown={(e) => e.stopPropagation()}
              className="font-bold font-mono text-xs truncate bg-transparent border-b border-[#080808] outline-none flex-1 min-w-0"
            />
          ) : (
            <div className="font-bold font-mono text-xs truncate uppercase tracking-wider">{el.name || "audio"}</div>
          )}
          {edit && (
            <label
              className="text-[10px] font-mono uppercase cursor-pointer hover:bg-[#080808] hover:text-[#E8E3D7] border border-[#080808] px-1 flex-shrink-0"
              onPointerDown={(e) => e.stopPropagation()}
            >
              +Cover
              <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
            </label>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggle}
            onPointerDown={(e) => e.stopPropagation()}
            className="border border-[#080808] px-2 py-0.5 text-[11px] font-mono hover:bg-[#1749E8] hover:text-[#E8E3D7] hover:border-[#1749E8] transition-colors flex-shrink-0 cursor-pointer"
          >
            {play ? "PAUSE" : "PLAY"}
          </button>
          <div
            ref={barRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="flex-1 h-2 border border-[#080808] relative cursor-pointer select-none bg-[#E8E3D7]"
            title="Click or drag to seek"
          >
            <div className="absolute inset-y-0 left-0 bg-[#1749E8] pointer-events-none" style={{ width: `${prog}%` }} />
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-3 bg-[#080808] pointer-events-none"
              style={{ left: `${prog}%` }}
            />
          </div>
          <div className="font-mono text-[10px] select-none flex-shrink-0 text-right min-w-[30px]">
            {formatTime(currentTime)}
          </div>
        </div>
      </div>
      <audio
        ref={ref}
        src={el.content}
        preload="metadata"
        onTimeUpdate={() => {
          if (!ref.current || isScrubbing) return;
          const cur = ref.current.currentTime;
          const dur = ref.current.duration || 0;
          setCurrentTime(cur);
          if (dur > 0) setProg((cur / dur) * 100);
        }}
        onEnded={() => {
          setPlay(false);
          setProg(0);
          setCurrentTime(0);
        }}
      />
    </div>
  );
}

function DraggableWallItem({
  el,
  edit,
  selected,
  scale,
  onStart,
  onDrag,
  onStop,
  del,
  hide,
  changeZ,
  toggleSelect,
  c,
}: {
  el: El;
  edit: boolean;
  selected: boolean;
  scale: number;
  onStart: (i: string, d: DraggableData) => void;
  onDrag: (i: string, d: DraggableData) => void;
  onStop: (i: string, d: DraggableData) => void;
  del: (i: string) => void;
  hide: (i: string) => void;
  changeZ: (i: string, delta: number) => void;
  toggleSelect: (i: string) => void;
  c: React.ReactNode;
}) {
  const nodeRef = useRef<HTMLDivElement>(null);
  const btnCls = "w-6 h-6 flex items-center justify-center cursor-pointer text-xs font-bold text-white";

  if (edit) {
    return (
      <Draggable
        key={el.id}
        position={{ x: el.x, y: el.y }}
        scale={scale}
        onStart={(_, d) => onStart(el.id, d)}
        onDrag={(_, d) => onDrag(el.id, d)}
        onStop={(_, d) => onStop(el.id, d)}
        handle=".handle"
        nodeRef={nodeRef}
      >
        <div
          ref={nodeRef}
          data-id={el.id}
          className={`absolute inline-block el hover:outline hover:outline-red-500 ${el.hidden ? "opacity-50" : ""} ${
            selected ? "outline outline-2 outline-green-500" : ""
          }`}
          style={{ zIndex: el.z || 1 }}
        >
          <div className="absolute -top-6 -left-2 flex gap-1 z-50">
            <div className={`handle ${btnCls} bg-red-500 cursor-move`}>☩</div>
            <div
              className={`${btnCls} ${selected ? "bg-green-500" : "bg-gray-500"}`}
              onClick={() => toggleSelect(el.id)}
              title="Select for Group Drag"
            >
              ✓
            </div>
            <div className={`${btnCls} bg-black`} onClick={() => del(el.id)}>
              X
            </div>
            <div className={`${btnCls} bg-blue-600`} onClick={() => hide(el.id)} title="Toggle Hidden">
              {el.hidden ? "👁" : "—"}
            </div>
            <div className={`${btnCls} bg-gray-700`} onClick={() => changeZ(el.id, 1)} title="Bring Forward">
              ↑
            </div>
            <div className={`${btnCls} bg-gray-700`} onClick={() => changeZ(el.id, -1)} title="Send Backward">
              ↓
            </div>
          </div>
          {c}
        </div>
      </Draggable>
    );
  }

  return (
    <div
      key={el.id}
      data-id={el.id}
      className={`absolute inline-block el ${
        el.type === "image" ? "hover:scale-[1.02] hover:z-[999] transition-transform duration-300" : ""
      }`}
      style={{ left: el.x, top: el.y, zIndex: el.z || 1 }}
    >
      {c}
    </div>
  );
}

function renderProceduralChunk(ctx: CanvasRenderingContext2D, el: ChunkElement, chunkIndex: number) {
  switch (el.type) {
    case "fold_crease": {
      ctx.save();
      if (el.axis === "h") {
        ctx.fillStyle = "rgba(8, 8, 8, 0.12)";
        ctx.fillRect(el.x, el.y, el.w, 1.2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
        ctx.fillRect(el.x, el.y + 1.2, el.w, 1.2);
      } else {
        ctx.fillStyle = "rgba(8, 8, 8, 0.1)";
        ctx.fillRect(el.x, el.y, 1.2, el.h);
        ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
        ctx.fillRect(el.x + 1.2, el.y, 1.2, el.h);
      }
      ctx.restore();
      break;
    }
    case "black_field": {
      ctx.save();
      ctx.fillStyle = PALETTE.black;
      if (!el.stepped) {
        ctx.fillRect(el.x, el.y, el.w, el.h);
      } else {
        ctx.beginPath();
        const cut = el.stepped;
        if (cut.cutX === "left") {
          ctx.moveTo(el.x, el.y);
          ctx.lineTo(el.x + el.w, el.y);
          ctx.lineTo(el.x + el.w, el.y + el.h);
          ctx.lineTo(el.x + cut.cutW, el.y + el.h);
          ctx.lineTo(el.x + cut.cutW, el.y + el.h - cut.cutH);
          ctx.lineTo(el.x, el.y + el.h - cut.cutH);
        } else {
          ctx.moveTo(el.x, el.y);
          ctx.lineTo(el.x + el.w - cut.cutW, el.y);
          ctx.lineTo(el.x + el.w - cut.cutW, el.y + cut.cutH);
          ctx.lineTo(el.x + el.w, el.y + cut.cutH);
          ctx.lineTo(el.x + el.w, el.y + el.h);
          ctx.lineTo(el.x, el.y + el.h);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      break;
    }
    case "diagram": {
      const seed = el.seed || chunkIndex * 1337 + (el.x | 0);
      const rng = new PRNG(seed);
      if (el.subType === "waveform") drawWaveformDiagram(ctx, el.x, el.y, el.w, el.h, rng);
      else if (el.subType === "celestial") drawCelestialDiagram(ctx, el.x, el.y, el.w, rng);
      else if (el.subType === "moon_phases") drawMoonPhasesStrip(ctx, el.x, el.y, el.w, el.h);
      else if (el.subType === "typography") drawTypographyColumn(ctx, el.x, el.y, el.w, el.h, rng);
      else if (el.subType === "ledger") drawLedgerFragment(ctx, el.x, el.y, el.w, el.h, rng);
      break;
    }
    case "cobalt_bar": {
      ctx.save();
      ctx.fillStyle = PALETTE.cobalt;
      ctx.fillRect(el.x, el.y, el.w, el.h);
      ctx.strokeStyle = PALETTE.black;
      ctx.lineWidth = 0.5;
      ctx.strokeRect(el.x, el.y, el.w, el.h);
      ctx.restore();
      break;
    }
    case "cobalt_shape": {
      ctx.save();
      ctx.fillStyle = PALETTE.cobalt;
      if (el.shape === "circle") {
        ctx.beginPath();
        ctx.arc(el.x, el.y, el.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = PALETTE.black;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      } else {
        ctx.fillRect(el.x, el.y, el.w, el.h);
        ctx.strokeStyle = PALETTE.black;
        ctx.lineWidth = 0.5;
        ctx.strokeRect(el.x, el.y, el.w, el.h);
      }
      ctx.restore();
      break;
    }
    case "cobalt_line": {
      ctx.save();
      ctx.strokeStyle = PALETTE.cobalt;
      ctx.lineWidth = el.lineWidth || 1.5;
      ctx.beginPath();
      ctx.moveTo(el.x1, el.y1);
      ctx.lineTo(el.x2, el.y2);
      ctx.stroke();
      drawRegistrationMarks(ctx, el.x1, el.y1, 6, true);
      drawRegistrationMarks(ctx, el.x2, el.y2, 6, true);
      ctx.restore();
      break;
    }
    case "redaction": {
      ctx.save();
      if (el.angle) {
        const cx = el.x + el.w / 2;
        const cy = el.y + el.h / 2;
        ctx.translate(cx, cy);
        ctx.rotate(el.angle);
        ctx.translate(-cx, -cy);
      }
      ctx.fillStyle = PALETTE.black;
      ctx.fillRect(el.x, el.y, el.w, el.h);
      ctx.restore();
      break;
    }
    case "stamp": {
      drawArchivalStamp(ctx, el.text, el.x, el.y, el.angle || 0, el.isCobalt);
      break;
    }
    case "tape": {
      ctx.save();
      ctx.translate(el.x + el.w / 2, el.y + el.h / 2);
      if (el.angle) ctx.rotate(el.angle);
      ctx.fillStyle = "rgba(218, 207, 178, 0.42)";
      ctx.fillRect(-el.w / 2, -el.h / 2, el.w, el.h);
      ctx.strokeStyle = "rgba(8, 8, 8, 0.12)";
      ctx.lineWidth = 0.5;
      ctx.strokeRect(-el.w / 2, -el.h / 2, el.w, el.h);
      ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
      ctx.fillRect(-el.w / 2, -el.h / 2, el.w, 1.5);
      ctx.restore();
      break;
    }
    case "scratch": {
      ctx.save();
      ctx.translate(el.x, el.y);
      ctx.rotate(el.angle);
      ctx.strokeStyle = el.isWhite ? "rgba(232, 227, 215, 0.7)" : "rgba(8, 8, 8, 0.65)";
      ctx.lineWidth = el.width;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(el.len, 0);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case "static_mark": {
      ctx.save();
      ctx.translate(el.x, el.y);
      drawRegistrationMarks(ctx, 0, 0, el.size, el.isCobalt);
      ctx.restore();
      break;
    }
  }
}

export default function ArchivalWall({ pageName }: { pageName: string }) {
  const [els, setEls] = useState<El[]>([]);
  const [edit, setEdit] = useState(false);
  const [load, setLoad] = useState(true);
  const [zoom, setZoom] = useState<string | null>(null);
  const [viewerKey, setViewerKey] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [boxSelect, setBoxSelect] = useState<{ startX: number; startY: number; endX: number; endY: number } | null>(null);
  const [promptVisible, setPromptVisible] = useState(true);
  const [scale, setScale] = useState(1);
  const [uploading, setUploading] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const posDisplayRef = useRef<HTMLSpanElement>(null);
  const chunkDisplayRef = useRef<HTMLSpanElement>(null);
  const dragStartPos = useRef<Record<string, { x: number; y: number }>>({});

  // Camera & physics refs for 60fps loop without React re-renders
  const camRef = useRef({
    x: 500,
    velocity: 0,
    moveLeft: false,
    moveRight: false,
    isDragging: false,
    lastPointerX: 0,
    scale: 1,
    width: 1280,
    height: 720,
    dpr: 1,
  });

  const editRef = useRef(edit);
  editRef.current = edit;
  const spaceRef = useRef(false);

  useEffect(() => {
    setViewerKey(localStorage.getItem("viewerKey") || "");
    fetch(`/api/state?page=${pageName}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setEls(d || []);
        setLoad(false);
      });
  }, [pageName]);

  const save = useCallback(
    async (e: El[]) => {
      try {
        const res = await fetch("/api/state", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeader() },
          body: JSON.stringify({ page: pageName, elements: e }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          alert(`Save failed (${res.status}): ${err.error || "Check database/admin config"}`);
        }
      } catch {
        alert("Save failed: network error.");
      }
    },
    [pageName]
  );

  const screenToWorld = useCallback((sx: number, sy: number) => {
    const c = camRef.current;
    return {
      x: c.x + (sx - c.width / 2) / c.scale,
      y: WALL_HEIGHT / 2 + (sy - c.height / 2) / c.scale,
    };
  }, []);

  // Main archival canvas + synced world DOM loop
  useEffect(() => {
    if (load) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const composer = new CollageComposer(pageName);
    const audio = new WallAudio();

    const noiseCanvas = document.createElement("canvas");
    noiseCanvas.width = 256;
    noiseCanvas.height = 256;
    const nctx = noiseCanvas.getContext("2d");
    if (nctx) {
      const imgData = nctx.createImageData(256, 256);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = Math.random() * 255;
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = Math.random() * 28 + 6;
      }
      nctx.putImageData(imgData, 0, 0);
    }

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const s = (h / WALL_HEIGHT) * 0.94;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      camRef.current.width = w;
      camRef.current.height = h;
      camRef.current.dpr = dpr;
      camRef.current.scale = s;
      setScale(s);
    };
    resize();
    window.addEventListener("resize", resize);

    let dismissed = false;
    const onFirstAction = () => {
      audio.play();
      if (!dismissed) {
        dismissed = true;
        setPromptVisible(false);
      }
    };

    const isTyping = () => {
      const tag = document.activeElement?.tagName;
      return tag === "TEXTAREA" || tag === "INPUT";
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (localStorage.getItem("adminKey") === "naechr") {
          setEdit((p) => !p);
        } else {
          const pass = prompt("Enter Admin Password:");
          if (pass === "naechr") {
            localStorage.setItem("adminKey", pass);
            setEdit(true);
          } else if (pass) {
            alert("Incorrect Admin Password.");
          }
        }
        return;
      }

      if (isTyping()) return;

      if (e.code === "Space") {
        e.preventDefault();
        spaceRef.current = true;
      } else if (e.code === "KeyA" || e.code === "ArrowLeft") {
        camRef.current.moveLeft = true;
        onFirstAction();
      } else if (e.code === "KeyD" || e.code === "ArrowRight") {
        camRef.current.moveRight = true;
        onFirstAction();
      } else if (e.code === "KeyM") {
        audio.toggle();
      } else if (e.code === "KeyF") {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen().catch(() => {});
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") spaceRef.current = false;
      if (e.code === "KeyA" || e.code === "ArrowLeft") camRef.current.moveLeft = false;
      if (e.code === "KeyD" || e.code === "ArrowRight") camRef.current.moveRight = false;
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) > 0.5) {
        camRef.current.x += (delta * 1.5) / camRef.current.scale;
        camRef.current.velocity = delta * 40;
        onFirstAction();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("pointerdown", onFirstAction, { once: true, passive: true });

    let raf = 0;
    let lastTime = performance.now();
    const acceleration = 2400;
    const friction = 0.88;
    const maxVelocity = 900;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      const c = camRef.current;

      let dir = 0;
      if (c.moveLeft) dir -= 1;
      if (c.moveRight) dir += 1;

      if (dir !== 0) {
        c.velocity += dir * acceleration * dt;
        c.velocity = Math.max(-maxVelocity, Math.min(maxVelocity, c.velocity));
      } else if (!c.isDragging) {
        c.velocity *= Math.pow(friction, dt * 60);
        if (Math.abs(c.velocity) < 0.5) c.velocity = 0;
      }

      c.x += c.velocity * dt;
      audio.updateVelocity(c.velocity);

      // Render procedural archival wall
      ctx.save();
      ctx.scale(c.dpr, c.dpr);
      ctx.fillStyle = PALETTE.paper;
      ctx.fillRect(0, 0, c.width, c.height);

      ctx.save();
      ctx.translate(c.width / 2, c.height / 2);
      ctx.scale(c.scale, c.scale);
      ctx.translate(-c.x, -WALL_HEIGHT / 2);

      const halfViewW = c.width / 2 / c.scale;
      const minX = c.x - halfViewW - 120;
      const maxX = c.x + halfViewW + 120;
      const startChunk = Math.floor(minX / CHUNK_WIDTH);
      const endChunk = Math.floor(maxX / CHUNK_WIDTH);

      for (let idx = startChunk; idx <= endChunk; idx++) {
        const chunk = composer.getChunk(idx);
        ctx.save();
        ctx.translate(chunk.worldX, 0);
        for (const el of chunk.elements) {
          renderProceduralChunk(ctx, el, chunk.index);
        }
        ctx.restore();
      }
      ctx.restore();

      // Film grain
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      const pattern = ctx.createPattern(noiseCanvas, "repeat");
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, c.width, c.height);
      }
      ctx.restore();

      // Gallery vignette
      ctx.save();
      const cx = c.width / 2;
      const cy = c.height / 2;
      const maxR = Math.sqrt(cx * cx + cy * cy);
      const grad = ctx.createRadialGradient(cx, cy, maxR * 0.45, cx, cy, maxR);
      grad.addColorStop(0, "rgba(8, 8, 8, 0)");
      grad.addColorStop(0.8, "rgba(8, 8, 8, 0.08)");
      grad.addColorStop(1, "rgba(8, 8, 8, 0.25)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.restore();

      ctx.restore();

      // Sync DOM media layer in exact lockstep
      if (worldRef.current) {
        const tx = c.width / 2 - c.x * c.scale;
        const ty = c.height / 2 - (WALL_HEIGHT / 2) * c.scale;
        worldRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${c.scale})`;
      }

      if (posDisplayRef.current) {
        const meters = (c.x / 100).toFixed(1);
        const sign = c.x >= 0 ? "+" : "";
        posDisplayRef.current.textContent = `LOC: ${sign}${meters} m`;
      }
      if (chunkDisplayRef.current) {
        const sector = Math.floor(c.x / CHUNK_WIDTH);
        const sectorSign = sector >= 0 ? "+" : "";
        chunkDisplayRef.current.textContent = `SECTOR ${sectorSign}${sector}`;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("wheel", onWheel);
      audio.destroy();
    };
  }, [load, pageName]);

  const upload = useCallback(
    async (f: File, x: number, y: number) => {
      setUploading(true);
      try {
        const json = await uploadMediaFile(f);
        const isAudio =
          f.type.startsWith("audio/") || /\.(mp3|wav|ogg|m4a|flac|aac)$/i.test(f.name);
        const type: Type = isAudio ? "audio" : "image";
        setEls((p) => {
          const nextZ = Math.max(...p.map((e) => e.z || 1), 0) + 1;
          const next = [...p, { id: id(), type, x, y, z: nextZ, content: json.url, name: json.name }];
          save(next);
          return next;
        });
      } catch (err) {
        alert(err instanceof Error ? err.message : "Upload failed.");
      } finally {
        setUploading(false);
      }
    },
    [save]
  );

  // Paste media directly onto the current spot on the wall
  useEffect(() => {
    const pst = async (e: ClipboardEvent) => {
      if (!edit || !e.clipboardData?.items) return;
      let offset = 0;
      for (const item of Array.from(e.clipboardData.items)) {
        if (item.type.includes("image") || item.type.includes("audio")) {
          const f = item.getAsFile();
          if (f) {
            const wx = camRef.current.x - 160 + (Math.random() - 0.5) * 80 + offset;
            const wy = 240 + (Math.random() - 0.5) * 120 + offset;
            await upload(f, wx, wy);
            offset += 40;
          }
        }
      }
    };
    window.addEventListener("paste", pst);
    return () => window.removeEventListener("paste", pst);
  }, [edit, upload]);

  const drop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!edit || !e.dataTransfer.files) return;
    const pt = screenToWorld(e.clientX, e.clientY);
    let offset = 0;
    for (const f of Array.from(e.dataTransfer.files)) {
      const isMedia =
        f.type.startsWith("image/") ||
        f.type.startsWith("audio/") ||
        /\.(png|jpe?g|gif|webp|svg|avif|mp3|wav|ogg|m4a|flac|aac)$/i.test(f.name);
      if (isMedia) {
        await upload(f, pt.x + offset, pt.y + offset);
        offset += 40;
      }
    }
  };

  const dbl = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (!edit || target.closest(".el") || target.closest(".no-pan") || target.closest("button")) return;
    const pt = screenToWorld(e.clientX, e.clientY);
    setEls((p) => {
      const nextZ = Math.max(...p.map((el) => el.z || 1), 0) + 1;
      const next = [
        ...p,
        {
          id: id(),
          type: "text" as Type,
          x: pt.x,
          y: pt.y,
          z: nextZ,
          content: "Text",
          style: { fontSize: "2rem" },
        },
      ];
      save(next);
      return next;
    });
  };

  const onStart = (i: string) => {
    if (selected.includes(i)) {
      const pos: Record<string, { x: number; y: number }> = {};
      els.forEach((el) => {
        if (selected.includes(el.id)) pos[el.id] = { x: el.x, y: el.y };
      });
      dragStartPos.current = pos;
    }
  };

  const onDrag = (i: string, d: DraggableData) => {
    if (!selected.includes(i)) return;
    const startPos = dragStartPos.current[i];
    if (!startPos) return;
    const dx = d.x - startPos.x;
    const dy = d.y - startPos.y;

    setEls((p) =>
      p.map((el) => {
        if (selected.includes(el.id) && el.id !== i && dragStartPos.current[el.id]) {
          return { ...el, x: dragStartPos.current[el.id].x + dx, y: dragStartPos.current[el.id].y + dy };
        }
        return el;
      })
    );
  };

  const onStop = (i: string, d: DraggableData) => {
    setEls((p) => {
      let next: El[];
      const startPos = dragStartPos.current[i];
      if (selected.includes(i) && startPos) {
        const dx = d.x - startPos.x;
        const dy = d.y - startPos.y;
        next = p.map((el) =>
          selected.includes(el.id) && dragStartPos.current[el.id]
            ? { ...el, x: dragStartPos.current[el.id].x + dx, y: dragStartPos.current[el.id].y + dy }
            : el
        );
      } else {
        next = p.map((el) => (el.id === i ? { ...el, x: d.x, y: d.y } : el));
      }
      save(next);
      return next;
    });
  };

  const del = (i: string) => {
    if (!edit) return;
    setEls((p) => {
      const next = p.filter((el) => el.id !== i);
      save(next);
      return next;
    });
  };

  const hide = (i: string) => {
    if (!edit) return;
    setEls((p) => {
      const next = p.map((el) => (el.id === i ? { ...el, hidden: !el.hidden } : el));
      save(next);
      return next;
    });
  };

  const changeZ = (i: string, delta: number) => {
    if (!edit) return;
    setEls((p) => {
      const next = p.map((el) => (el.id === i ? { ...el, z: (el.z || 1) + delta } : el));
      save(next);
      return next;
    });
  };

  const setCover = (i: string, url: string) => {
    if (!edit) return;
    setEls((p) => {
      const next = p.map((el) => (el.id === i ? { ...el, cover: url } : el));
      save(next);
      return next;
    });
  };

  // Arrange selected (or all) items horizontally along the endless wall
  const applyGrid = () => {
    setEls((p) => {
      const targets = selected.length > 0 ? p.filter((e) => selected.includes(e.id)) : p;
      const others = selected.length > 0 ? p.filter((e) => !selected.includes(e.id)) : [];
      const sorted = [...targets].sort((a, b) => (Math.abs(a.x - b.x) < 200 ? a.y - b.y : a.x - b.x));
      const startX = sorted.length > 0 ? Math.min(...sorted.map((e) => e.x)) : 80;

      const newTargets = sorted.map((el, idx) => ({
        ...el,
        x: startX + Math.floor(idx / 2) * 400,
        y: idx % 2 === 0 ? 110 : 560,
      }));
      const next = [...others, ...newTargets];
      save(next);
      return next;
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest(".el") || t.closest("button") || t.closest("input") || t.closest("textarea") || t.closest(".no-pan")) {
      return;
    }

    if (!edit || spaceRef.current) {
      camRef.current.isDragging = true;
      camRef.current.lastPointerX = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (edit) {
      setBoxSelect({ startX: e.clientX, startY: e.clientY, endX: e.clientX, endY: e.clientY });
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (camRef.current.isDragging) {
      const dx = e.clientX - camRef.current.lastPointerX;
      camRef.current.lastPointerX = e.clientX;
      camRef.current.x -= dx / camRef.current.scale;
      camRef.current.velocity = -dx / 0.016;
    } else if (boxSelect) {
      setBoxSelect((p) => (p ? { ...p, endX: e.clientX, endY: e.clientY } : null));
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (camRef.current.isDragging) {
      camRef.current.isDragging = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
    } else if (boxSelect) {
      const left = Math.min(boxSelect.startX, boxSelect.endX);
      const right = Math.max(boxSelect.startX, boxSelect.endX);
      const top = Math.min(boxSelect.startY, boxSelect.endY);
      const bottom = Math.max(boxSelect.startY, boxSelect.endY);

      if (right - left > 5 || bottom - top > 5) {
        const newlySelected = e.shiftKey ? [...selected] : [];
        document.querySelectorAll(".el").forEach((node) => {
          const rect = node.getBoundingClientRect();
          const intersects = !(rect.right < left || rect.left > right || rect.bottom < top || rect.top > bottom);
          const elId = (node as HTMLElement).dataset.id;
          if (intersects && elId && !newlySelected.includes(elId)) {
            newlySelected.push(elId);
          }
        });
        setSelected(newlySelected);
      }
      setBoxSelect(null);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
    }
  };

  if (load) {
    return <main className="w-screen h-screen bg-[#080808]" />;
  }

  return (
    <main
      className="w-screen h-screen overflow-hidden relative touch-none select-none bg-[#080808]"
      onDoubleClick={dbl}
      onDrop={drop}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      style={{ cursor: edit ? "crosshair" : "grab" }}
    >
      {/* Procedural Archival Wall Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block pointer-events-none" />

      {/* Archival HUD Header */}
      <header className="no-pan absolute top-4 left-6 right-6 flex justify-between items-center z-[9000] pointer-events-none font-mono text-[11px] tracking-[2px] text-[#080808]">
        <div className="pointer-events-auto flex items-center gap-3 bg-[#E8E3D7]/90 px-2.5 py-1 border border-[#080808]/40">
          <Link href="/" className="hover:text-[#1749E8] transition-colors font-bold">
            ←
          </Link>
          <span className="font-serif text-[13px] font-bold uppercase tracking-[2px]">{pageName}.</span>
        </div>
        <div className="bg-[#E8E3D7]/90 px-2.5 py-1 border border-[#080808]/40 flex items-center">
          <span ref={posDisplayRef}>LOC: +5.0 m</span>
          <span className="mx-2 opacity-40">|</span>
          <span ref={chunkDisplayRef}>SECTOR +0</span>
        </div>
      </header>

      {/* Intro Prompt */}
      <div
        className={`fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#080808] text-[#E8E3D7] px-9 py-6 text-center border-l-[6px] border-[#1749E8] shadow-2xl pointer-events-none z-[8500] font-mono transition-all duration-1000 ${
          promptVisible ? "opacity-100" : "opacity-0 -translate-y-[46%]"
        }`}
      >
        <div className="text-[14px] font-bold tracking-[3px] mb-1.5">USE A / D OR ARROWS TO MOVE</div>
        <div className="text-[10px] tracking-[1.5px] opacity-65">DRAG OR HORIZONTAL SCROLL ALSO ENABLED</div>
      </div>

      {/* Admin Toolbar */}
      {edit && (
        <div className="no-pan fixed top-14 left-6 z-[9999] flex flex-wrap gap-3 items-center font-mono">
          <div className="text-[#E8E3D7] bg-[#080808] border border-[#1749E8] px-2.5 py-1 text-xs font-bold tracking-wider">
            [ADMIN MODE ACTIVE]{uploading ? " UPLOADING..." : ""}
          </div>
          <div className="flex gap-1.5">
            <label className="text-[#E8E3D7] border border-[#E8E3D7]/60 px-2 py-1 text-xs hover:bg-[#1749E8] hover:border-[#1749E8] transition-colors bg-[#080808]/85 cursor-pointer">
              + UPLOAD
              <input
                type="file"
                multiple
                accept="image/*,audio/*"
                className="hidden"
                onChange={async (e) => {
                  const files = e.target.files;
                  if (!files) return;
                  let offset = 0;
                  for (const f of Array.from(files)) {
                    await upload(f, camRef.current.x - 160 + offset, 260 + offset);
                    offset += 40;
                  }
                  e.target.value = "";
                }}
              />
            </label>
            <button
              onClick={() => setSelected(els.map((e) => e.id))}
              className="text-[#E8E3D7] border border-[#E8E3D7]/60 px-2 py-1 text-xs hover:bg-[#E8E3D7] hover:text-[#080808] transition-colors bg-[#080808]/85"
            >
              SELECT ALL
            </button>
            <button
              onClick={() => setSelected([])}
              className="text-[#E8E3D7] border border-[#E8E3D7]/60 px-2 py-1 text-xs hover:bg-[#E8E3D7] hover:text-[#080808] transition-colors bg-[#080808]/85"
            >
              DESELECT ALL
            </button>
            <button
              onClick={applyGrid}
              className="text-[#E8E3D7] border border-[#E8E3D7]/60 px-2 py-1 text-xs hover:bg-[#E8E3D7] hover:text-[#080808] transition-colors bg-[#080808]/85"
              title="Arrange items horizontally along the wall"
            >
              GRID
            </button>
            {selected.length > 0 && (
              <button
                onClick={() => {
                  setEls((p) => {
                    const next = p.filter((e) => !selected.includes(e.id));
                    save(next);
                    return next;
                  });
                  setSelected([]);
                }}
                className="text-red-400 border border-red-500 px-2 py-1 text-xs hover:bg-red-500 hover:text-white transition-colors bg-[#080808]/85"
              >
                DELETE SELECTED
              </button>
            )}
          </div>
          <div className="text-[10px] text-[#E8E3D7] bg-[#080808]/75 px-2 py-1 border border-[#E8E3D7]/20">
            CTRL+V PASTE MEDIA · DBL-CLICK TEXT · SPACE+DRAG PAN
          </div>
        </div>
      )}

      {/* Secret Access Dot */}
      <div
        className="no-pan fixed bottom-2 right-2 w-2 h-2 rounded-full opacity-10 hover:opacity-100 cursor-crosshair z-[9999] bg-black"
        title="Secret Access"
        onClick={() => {
          const pass = prompt("Enter Secret Key:");
          if (pass === "mirage") {
            localStorage.setItem("viewerKey", pass);
            setViewerKey(pass);
            alert("Hidden entries revealed.");
          } else if (pass) {
            alert("Incorrect key.");
          }
        }}
      />

      {/* World-Space Interactive Media Layer (synced 1:1 with canvas camera) */}
      <div ref={worldRef} className="absolute top-0 left-0 origin-top-left will-change-transform">
        {els
          .filter((el) => !el.hidden || edit || viewerKey === "mirage")
          .map((el) => {
            let c: React.ReactNode;
            if (el.type === "text") {
              const inner = edit ? (
                <textarea
                  value={el.content}
                  onChange={(e) =>
                    setEls((p) => p.map((item) => (item.id === el.id ? { ...item, content: e.target.value } : item)))
                  }
                  onBlur={() => (el.content.trim() === "" ? del(el.id) : save(els))}
                  className="bg-[#E8E3D7]/90 text-[#080808] p-2 border border-[#080808]/30 outline-none overflow-hidden resize-none w-[650px] max-w-[85vw]"
                  style={{ ...el.style, whiteSpace: "pre-wrap" }}
                  rows={Math.max(2, el.content.split("\n").length)}
                />
              ) : (
                <div
                  className="w-max max-w-[650px] leading-relaxed bg-[#E8E3D7]/85 text-[#080808] px-3 py-1.5 border border-[#080808]/20"
                  style={{ ...el.style, whiteSpace: "pre-wrap" }}
                >
                  {el.content}
                </div>
              );

              c = <div className="flex flex-col w-max max-w-[650px]">{inner}</div>;
            } else if (el.type === "audio") {
              c = (
                <AudioCard
                  el={el}
                  edit={edit}
                  setCover={setCover}
                  updateName={(itemId, name) => {
                    setEls((p) => {
                      const next = p.map((item) => (item.id === itemId ? { ...item, name } : item));
                      save(next);
                      return next;
                    });
                  }}
                />
              );
            } else {
              c = (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={el.content}
                  alt=""
                  draggable={false}
                  className={`max-w-[350px] max-h-[450px] border border-[#080808] shadow-[4px_4px_0_rgba(8,8,8,0.65)] ${
                    !edit ? "cursor-zoom-in" : ""
                  }`}
                  onClick={() => !edit && setZoom(el.content)}
                />
              );
            }

            return (
              <DraggableWallItem
                key={el.id}
                el={el}
                edit={edit}
                selected={selected.includes(el.id)}
                scale={scale}
                onStart={onStart}
                onDrag={onDrag}
                onStop={onStop}
                del={del}
                hide={hide}
                changeZ={changeZ}
                toggleSelect={(i) => setSelected((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))}
                c={c}
              />
            );
          })}
      </div>

      {/* Box Selection Overlay */}
      {boxSelect && (
        <div
          className="fixed border border-[#1749E8] bg-[#1749E8]/15 z-[9999] pointer-events-none"
          style={{
            left: Math.min(boxSelect.startX, boxSelect.endX),
            top: Math.min(boxSelect.startY, boxSelect.endY),
            width: Math.abs(boxSelect.endX - boxSelect.startX),
            height: Math.abs(boxSelect.endY - boxSelect.startY),
          }}
        />
      )}

      {/* Image Lightbox */}
      {zoom && (
        <div
          className="no-pan fixed inset-0 z-[10000] flex items-center justify-center bg-[#080808]/90 cursor-zoom-out"
          onClick={() => setZoom(null)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoom} alt="" className="max-w-[95vw] max-h-[95vh] object-contain border border-[#E8E3D7]/30 shadow-2xl" />
        </div>
      )}
    </main>
  );
}
