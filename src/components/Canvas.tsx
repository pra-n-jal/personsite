import React, { useState, useEffect } from "react";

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

function Audio({ el, edit }: { el: El; edit: boolean }) {
  const [play, setPlay] = useState(false);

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
  const [prog, setProg] = useState(0);
  const ref = React.useRef<HTMLAudioElement>(null);

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!ref.current) return;
    play ? ref.current.pause() : ref.current.play();
    setPlay(!play);
  };

  return (
    <div className="border border-black bg-white flex flex-col min-w-[200px] p-2 gap-2">
      {edit ? (
        <input
          type="text"
          value={el.name || ""}
          placeholder="audio"
          onChange={(e) => {
            el.name = e.target.value;
          }}
          className="font-bold font-mono text-sm truncate bg-transparent border-b border-black outline-none flex-1 min-w-0"
        />
      ) : (
        <div className="font-bold font-mono text-sm truncate">{el.name || "audio"}</div>
      )}
      <div className="flex items-center gap-2">
        <button onClick={toggle} className="border border-black px-2 py-0.5 text-xs hover:bg-black hover:text-white transition-colors">
          {play ? "PAUSE" : "PLAY"}
        </button>
        <div className="flex-1 h-2 border border-black relative cursor-pointer" onClick={(e) => {
            e.stopPropagation();
            if (!ref.current) return;
            const b = e.currentTarget.getBoundingClientRect();
            const pct = (e.clientX - b.left) / b.width;
            ref.current.currentTime = pct * ref.current.duration;
            setProg(pct * 100);
          }}>
          <div className="absolute inset-y-0 left-0 bg-black" style={{ width: `${prog}%` }} />
        </div>
      </div>
      <audio ref={ref} src={el.content} onTimeUpdate={() => ref.current && setProg((ref.current.currentTime / ref.current.duration) * 100)} onEnded={() => setPlay(false)} />
    </div>
  );
}

export default function Canvas({ pageName, children }: { pageName: string; children?: React.ReactNode }) {
  const applyGrid = () => {
    setEls((p) => {
      const sorted = [...p].sort((a, b) => a.y - b.y);
      const cols = 3;
      return sorted.map((el, i) => ({
        ...el,
        x: 50 + (i % cols) * 380,
        y: 100 + Math.floor(i / cols) * 450,
      }));
    });
  };
  const [edit, setEdit] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [space, setSpace] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [boxSelect, setBoxSelect] = useState<{ startX: number; startY: number; endX: number; endY: number } | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (zoom) {
          setZoom(null);
          return;
        }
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
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, []);
  const [load, setLoad] = useState(true);
  useEffect(() => {
    fetch(`/api/state?page=${pageName}`)
      .then((r) => r.json())
      .then((d) => {
        setEls(d || []);
        setLoad(false);
      });
  }, [pageName]);

  const save = (e: El[]) => {
    fetch("/api/state", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("adminKey") || ""}` },
      body: JSON.stringify({ page: pageName, elements: e }),
    });
  };

  const [els, setEls] = useState<El[]>([
    { id: id(), type: "text", x: 100, y: 100, z: 1, content: "Initial item on " + pageName }
  ]);

  return (
    <main
      className="w-screen h-screen overflow-hidden relative touch-none"
      onWheel={(e) => !e.ctrlKey && !e.metaKey && setPan((p) => ({ x: 0, y: p.y - e.deltaY }))}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        // File drop handled on canvas
      }}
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
          <div className={`absolute p-2 border bg-white cursor-move ${el.hidden ? "opacity-50 border-dashed border-gray-500" : "border-black"}`} style={{ zIndex: el.z || 1 }}>
            {edit && (
              <div className="absolute -top-6 -left-2 flex gap-1 z-50">
                <button className="w-5 h-5 bg-black text-white text-xs font-bold" onClick={() => setEls((p) => p.filter((x) => x.id !== el.id))}>X</button>
                <button className="w-5 h-5 bg-blue-500 text-white text-xs font-bold" onClick={() => setEls((p) => p.map((x) => x.id === el.id ? { ...x, hidden: !x.hidden } : x))}>{el.hidden ? "👁" : "—"}</button>
                <button className="w-5 h-5 bg-gray-600 text-white text-xs font-bold" onClick={() => setEls((p) => p.map((x) => x.id === el.id ? { ...x, z: (x.z || 1) + 1 } : x))}>↑</button>
                <button className="w-5 h-5 bg-gray-600 text-white text-xs font-bold" onClick={() => setEls((p) => p.map((x) => x.id === el.id ? { ...x, z: (x.z || 1) - 1 } : x))}>↓</button>
              </div>
            )}
            {el.type === "image" ? (
              <img src={el.content} alt="" className="max-w-[350px] max-h-[450px] hover:scale-[1.02] transition-transform duration-300 pointer-events-none" />
            ) : (
              <div>{el.content}</div>
            )}
          </div>
        </Draggable>
      ))}
      {zoom && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-white/90 cursor-zoom-out" onClick={() => setZoom(null)}>
          <img src={zoom} alt="" className="max-w-[95vw] max-h-[95vh] object-contain drop-shadow-2xl" />
        </div>
      )}
    </main>
  );
}
