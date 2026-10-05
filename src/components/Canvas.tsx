"use client";

import React, { useState } from "react";
import Draggable from "react-draggable";

export default function Canvas({ pageName, children }: { pageName: string; children?: React.ReactNode }) {
  const [els, setEls] = useState([
    { id: "1", type: "text", x: 100, y: 100, content: "Initial item on " + pageName }
  ]);

  return (
    <main className="w-screen h-screen overflow-hidden relative">
      {children}
      {els.map((el) => (
        <Draggable key={el.id} defaultPosition={{ x: el.x, y: el.y }}>
          <div className="absolute p-2 border border-black bg-white cursor-move">
            {el.content}
          </div>
        </Draggable>
      ))}
    </main>
  );
}
