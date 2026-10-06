"use client";

import React, { useState } from "react";
import Draggable, { DraggableData } from "react-draggable";
import { v4 as id } from "uuid";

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

export default function Canvas({ pageName, children }: { pageName: string; children?: React.ReactNode }) {
  const [els, setEls] = useState<El[]>([
    { id: id(), type: "text", x: 100, y: 100, z: 1, content: "Initial item on " + pageName }
  ]);

  return (
    <main
      className="w-screen h-screen overflow-hidden relative touch-none"
      onDoubleClick={(e) => {
        const target = e.target as HTMLElement;
        if (target.closest(".el")) return;
        const nextZ = Math.max(...els.map((el) => el.z || 1), 0) + 1;
        const dateStr = pageName === "grim"
          ? new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" }).toLowerCase()
          : undefined;
        setEls((p) => [...p, { id: id(), type: "text", x: e.pageX, y: e.pageY, z: nextZ, content: "Text", style: { fontSize: "2rem" }, date: dateStr }]);
      }}
    >
      {children}
      {els.map((el) => (
        <Draggable key={el.id} position={{ x: el.x, y: el.y }} onStop={(_, d) => {
          setEls((p) => p.map((item) => (item.id === el.id ? { ...item, x: d.x, y: d.y } : item)));
        }}>
          <div className="absolute p-2 border border-black bg-white cursor-move" style={{ zIndex: el.z || 1 }}>
            {el.content}
          </div>
        </Draggable>
      ))}
    </main>
  );
}
