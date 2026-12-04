"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Draggable, { DraggableData } from "react-draggable";
import { v4 as id } from "uuid";
import { uploadMediaFile } from "@/lib/clientUpload";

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

function Audio({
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
    play ? ref.current.pause() : ref.current.play();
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
    if (!sec || isNaN(sec)) return "0:0";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s}`;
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
    <div className={`border border-black bg-white flex flex-col ${el.cover ? "w-[260px]" : "min-w-[220px] p-2 gap-2"}`}>
      {el.cover && (
        <div className="w-full aspect-square border-b border-black relative group">
          <img src={el.cover} alt="" className="w-full h-full object-cover pointer-events-none" />
        </div>
      )}
      <div className={el.cover ? "p-2 flex flex-col gap-2" : ""}>
        <div className="flex justify-between items-center gap-1">
          {edit ? (
            <input
              type="text"
              value={el.name || ""}
              placeholder="audio"
              onChange={(e) => updateName?.(el.id, e.target.value)}
              onPointerDown={(e) => e.stopPropagation()}
              className="font-bold font-mono text-sm truncate bg-transparent border-b border-black outline-none flex-1 min-w-0"
            />
          ) : (
            <div className="font-bold font-mono text-sm truncate">{el.name || "audio"}</div>
          )}
          {edit && (
            <label className="text-[10px] uppercase cursor-pointer hover:bg-black hover:text-white border border-black px-1 flex-shrink-0" onPointerDown={(e) => e.stopPropagation()}>
              +Cover
              <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
            </label>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggle}
            onPointerDown={(e) => e.stopPropagation()}
            className="border border-black px-2 py-0.5 text-xs hover:bg-black hover:text-white transition-colors flex-shrink-0 cursor-pointer"
          >
            {play ? "PAUSE" : "PLAY"}
          </button>
          <div
            ref={barRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="flex-1 h-2 border border-black relative cursor-pointer select-none"
            title="Click or drag to seek"
          >
            <div className="absolute inset-y-0 left-0 bg-black pointer-events-none" style={{ width: `${prog}%` }} />
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-3 bg-black pointer-events-none"
              style={{ left: `${prog}%` }}
            />
          </div>
          <div className="font-mono text-[10px] select-none flex-shrink-0 text-right min-w-[24px]">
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

function DraggableItem({
  el,
  edit,
  selected,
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
        onStart={(_, d) => onStart(el.id, d)}
        onDrag={(_, d) => onDrag(el.id, d)}
        onStop={(_, d) => onStop(el.id, d)}
        handle=".handle"
        nodeRef={nodeRef}
      >
        <div
          ref={nodeRef}
          data-id={el.id}
          className={`absolute inline-block el hover:outline hover:outline-red-500 ${el.hidden ? "opacity-50" : ""} ${selected ? "outline outline-2 outline-green-500" : ""}`}
          style={{ zIndex: el.z || 1 }}
        >
          <div className="absolute -top-6 -left-2 flex gap-1 z-50">
            <div className={`handle ${btnCls} bg-red-500 cursor-move`}>☩</div>
            <div className={`${btnCls} ${selected ? "bg-green-500" : "bg-gray-400"}`} onClick={() => toggleSelect(el.id)} title="Select for Group Drag">✓</div>
            <div className={`${btnCls} bg-black`} onClick={() => del(el.id)}>X</div>
            <div className={`${btnCls} bg-blue-500`} onClick={() => hide(el.id)} title="Toggle Hidden">{el.hidden ? "👁" : "—"}</div>
            <div className={`${btnCls} bg-gray-600`} onClick={() => changeZ(el.id, 1)} title="Bring Forward">↑</div>
            <div className={`${btnCls} bg-gray-600`} onClick={() => changeZ(el.id, -1)} title="Send Backward">↓</div>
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
      className={`absolute inline-block el ${!edit && el.type === "image" ? "hover:scale-[1.02] hover:z-[999] transition-transform duration-300" : ""}`}
      style={{ left: el.x, top: el.y, zIndex: el.z || 1 }}
    >
      {c}
    </div>
  );
}

export default function Canvas({ pageName, children }: { pageName: string; children?: React.ReactNode }) {
  const [els, setEls] = useState<El[]>([]);
  const [edit, setEdit] = useState(false);
  const [load, setLoad] = useState(true);
  const [zoom, setZoom] = useState<string | null>(null);
  const [viewerKey, setViewerKey] = useState("");
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [space, setSpace] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [boxSelect, setBoxSelect] = useState<{ startX: number; startY: number; endX: number; endY: number } | null>(null);
  const dragStartPos = useRef<Record<string, { x: number; y: number }>>({});

  useEffect(() => {
    fetch(`/api/state?page=${pageName}`)
      .then((r) => r.json())
      .then((d) => {
        setViewerKey(localStorage.getItem("viewerKey") || "");
        setEls(d || []);
        setLoad(false);
      });
  }, [pageName]);

  const save = useCallback(
    (e: El[]) => {
      fetch("/api/state", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify({ page: pageName, elements: e }),
      });
    },
    [pageName],
  );

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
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
      }
      if (e.code === "Space" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        setSpace(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpace(false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const upload = async (f: File, x: number, y: number) => {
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
    }
  };

  useEffect(() => {
    const pst = async (e: ClipboardEvent) => {
      if (!edit || !e.clipboardData?.items) return;
      let offset = 0;
      for (const item of Array.from(e.clipboardData.items)) {
        if (item.type.includes("image") || item.type.includes("audio")) {
          const f = item.getAsFile();
          if (f) {
            await upload(f, 100 - pan.x + Math.random() * 50 + offset, 100 - pan.y + Math.random() * 50 + offset);
            offset += 30;
          }
        }
      }
    };
    window.addEventListener("paste", pst);
    return () => window.removeEventListener("paste", pst);
  }, [edit, save, pan]);

  const drop = async (e: React.DragEvent) => {
    e.preventDefault();
    if (!edit || !e.dataTransfer.files) return;
    let offset = 0;
    for (const f of Array.from(e.dataTransfer.files)) {
      if (f.type.startsWith("image/") || f.type.startsWith("audio/")) {
        await upload(f, e.pageX - pan.x + offset, e.pageY - pan.y + offset);
        offset += 40;
      }
    }
  };

  const dbl = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (!edit || target.closest(".el") || target.closest(".no-pan")) return;
    setEls((p) => {
      const dateStr =
        pageName === "grim"
          ? new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" }).toLowerCase()
          : undefined;
      const nextZ = Math.max(...p.map((el) => el.z || 1), 0) + 1;
      const next = [...p, { id: id(), type: "text" as Type, x: e.pageX - pan.x, y: e.pageY - pan.y, z: nextZ, content: "Text", style: { fontSize: "2rem" }, date: dateStr }];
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
      }),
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
            : el,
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

  const applyGrid = () => {
    setEls((p) => {
      const targets = selected.length > 0 ? p.filter((e) => selected.includes(e.id)) : p;
      const others = selected.length > 0 ? p.filter((e) => !selected.includes(e.id)) : [];
      const sorted = [...targets].sort((a, b) => (Math.abs(a.y - b.y) < 200 ? a.x - b.x : a.y - b.y));
      const numCols = Math.max(1, Math.floor((window.innerWidth - 100) / 380));
      const startY = sorted.length > 0 ? Math.max(50, sorted[0].y) : 100;

      const newTargets = sorted.map((el, idx) => ({
        ...el,
        x: 50 + (idx % numCols) * 380,
        y: startY + Math.floor(idx / numCols) * 500,
      }));
      const next = [...others, ...newTargets];
      save(next);
      return next;
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const t = e.target as HTMLElement;
    if ((space || !edit) && !t.closest(".el") && !t.closest("button") && !t.closest(".no-pan")) {
      setIsPanning(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (edit && !space && !t.closest(".el") && !t.closest("button")) {
      setBoxSelect({ startX: e.clientX, startY: e.clientY, endX: e.clientX, endY: e.clientY });
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (isPanning) {
      setPan((p) => ({ x: 0, y: p.y + e.movementY }));
    } else if (boxSelect) {
      setBoxSelect((p) => (p ? { ...p, endX: e.clientX, endY: e.clientY } : null));
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (isPanning) {
      setIsPanning(false);
      e.currentTarget.releasePointerCapture(e.pointerId);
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
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  if (load) return null;

  return (
    <main
      className="w-screen h-screen overflow-hidden relative touch-none"
      onDoubleClick={dbl}
      onDrop={drop}
      onDragOver={(e) => e.preventDefault()}
      onWheel={(e) => !e.ctrlKey && !e.metaKey && setPan((p) => ({ x: 0, y: p.y - e.deltaY }))}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      style={{ cursor: space ? "grab" : edit ? "crosshair" : "default" }}
    >
      {edit && (
        <div className="fixed top-2 left-2 z-[9999] flex gap-4 items-center mix-blend-difference pointer-events-none">
          <div className="text-red-500 font-bold text-xl">[ADMIN MODE ACTIVE]</div>
          <div className="pointer-events-auto flex gap-2">
            <button onClick={() => setSelected(els.map((e) => e.id))} className="text-white border border-white px-2 py-1 text-xs hover:bg-white hover:text-black transition-colors bg-black/50">SELECT ALL</button>
            <button onClick={() => setSelected([])} className="text-white border border-white px-2 py-1 text-xs hover:bg-white hover:text-black transition-colors bg-black/50">DESELECT ALL</button>
            <button onClick={applyGrid} className="text-white border border-white px-2 py-1 text-xs hover:bg-white hover:text-black transition-colors bg-black/50">GRID</button>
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
                className="text-red-500 border border-red-500 px-2 py-1 text-xs hover:bg-red-500 hover:text-white transition-colors bg-black/50"
              >
                DELETE SELECTED
              </button>
            )}
          </div>
        </div>
      )}

      <div
        className="fixed bottom-2 right-2 w-2 h-2 rounded-full opacity-10 hover:opacity-100 cursor-crosshair z-[9999] bg-black"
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

      <div className="absolute inset-0 origin-top-left" style={{ transform: `translate(${pan.x}px, ${pan.y}px)` }}>
        {children}
        {els
          .filter((el) => !el.hidden || edit || viewerKey === "mirage")
          .map((el) => {
            let c: React.ReactNode;
            if (el.type === "text") {
              const inner = edit ? (
                <textarea
                  value={el.content}
                  onChange={(e) => setEls((p) => p.map((item) => (item.id === el.id ? { ...item, content: e.target.value } : item)))}
                  onBlur={() => (el.content.trim() === "" ? del(el.id) : save(els))}
                  className="bg-transparent border-none outline-none overflow-hidden resize-none w-[650px] max-w-[85vw]"
                  style={{ ...el.style, whiteSpace: "pre-wrap" }}
                  rows={Math.max(2, el.content.split("\n").length)}
                />
              ) : (
                <div
                  className="w-max max-w-[650px] leading-relaxed"
                  style={{ ...el.style, whiteSpace: "pre-wrap" }}
                >
                  {el.content}
                </div>
              );

              c = (
                <div className="flex flex-col w-max max-w-[650px]">
                  {el.date && <div className="text-[10px] text-gray-500 mb-1 opacity-70 tracking-widest">{el.date}</div>}
                  {inner}
                </div>
              );
            } else if (el.type === "audio") {
              c = (
                <Audio
                  el={el}
                  edit={edit}
                  setCover={setCover}
                  updateName={(id, name) => {
                    setEls((p) => {
                      const next = p.map((item) => (item.id === id ? { ...item, name } : item));
                      save(next);
                      return next;
                    });
                  }}
                />
              );
            } else {
              c = (
                <img
                  src={el.content}
                  alt=""
                  draggable={false}
                  className={`max-w-[350px] max-h-[450px] ${!edit ? "cursor-zoom-in" : ""}`}
                  onClick={() => !edit && setZoom(el.content)}
                />
              );
            }

            return (
              <DraggableItem
                key={el.id}
                el={el}
                edit={edit}
                selected={selected.includes(el.id)}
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

      {boxSelect && (
        <div
          className="fixed border border-white bg-white/10 z-[9999] pointer-events-none mix-blend-difference"
          style={{
            left: Math.min(boxSelect.startX, boxSelect.endX),
            top: Math.min(boxSelect.startY, boxSelect.endY),
            width: Math.abs(boxSelect.endX - boxSelect.startX),
            height: Math.abs(boxSelect.endY - boxSelect.startY),
          }}
        />
      )}

      {zoom && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-white/90 cursor-zoom-out" onClick={() => setZoom(null)}>
          <img src={zoom} alt="" className="max-w-[95vw] max-h-[95vh] object-contain drop-shadow-2xl" />
        </div>
      )}
    </main>
  );
}
