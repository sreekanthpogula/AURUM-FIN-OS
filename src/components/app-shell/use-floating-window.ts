"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "aurumos-ai-panel-geometry";
const DEFAULT_WIDTH = 400;
const DEFAULT_HEIGHT = 580;
const MIN_WIDTH = 320;
const MIN_HEIGHT = 380;
const MARGIN = 24;
/** Leaves room below the window for the floating action button. */
const FAB_CLEARANCE = 76;

export interface Geometry {
  x: number;
  y: number;
  width: number;
  height: number;
}

const FIXED_INITIAL_GEOMETRY: Geometry = { x: 0, y: 0, width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT };

function clampGeometry(geo: Geometry): Geometry {
  const maxX = Math.max(MARGIN, window.innerWidth - geo.width - MARGIN);
  const maxY = Math.max(MARGIN, window.innerHeight - geo.height - MARGIN);
  return {
    ...geo,
    x: Math.min(Math.max(MARGIN, geo.x), maxX),
    y: Math.min(Math.max(MARGIN, geo.y), maxY),
  };
}

function computeDefaultGeometry(): Geometry {
  return clampGeometry({
    x: window.innerWidth - DEFAULT_WIDTH - MARGIN,
    y: window.innerHeight - DEFAULT_HEIGHT - MARGIN - FAB_CLEARANCE,
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
  });
}

/**
 * Runs once as a useState lazy initializer (not a mount effect) so it never
 * triggers a second render. Safe under SSR: the `window`-dependent branch
 * only executes client-side, and the floating window it sizes is gated
 * behind `open` (false on both server and initial client render), so there
 * is no hydration mismatch to worry about.
 */
function loadInitialGeometry(): Geometry {
  if (typeof window === "undefined") return FIXED_INITIAL_GEOMETRY;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return clampGeometry(JSON.parse(raw) as Geometry);
  } catch {
    // corrupt storage — fall through to computed default
  }
  return computeDefaultGeometry();
}

/** Drag-to-move + drag-to-resize for a floating window, with position/size persisted across sessions. */
export function useFloatingWindow() {
  const [geometry, setGeometry] = useState<Geometry>(loadInitialGeometry);
  const [interacting, setInteracting] = useState<"drag" | "resize" | null>(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  const resizeStart = useRef({ x: 0, y: 0, width: 0, height: 0 });

  useEffect(() => {
    function handleWindowResize() {
      setGeometry((g) => clampGeometry(g));
    }
    window.addEventListener("resize", handleWindowResize);
    return () => window.removeEventListener("resize", handleWindowResize);
  }, []);

  const persist = useCallback((geo: Geometry) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(geo));
    } catch {
      // ignore quota/private-mode errors — dragging still works, just won't stick
    }
  }, []);

  const startDrag = useCallback(
    (event: React.PointerEvent) => {
      event.preventDefault();
      dragOffset.current = { x: event.clientX - geometry.x, y: event.clientY - geometry.y };
      setInteracting("drag");
    },
    [geometry.x, geometry.y],
  );

  const startResize = useCallback(
    (event: React.PointerEvent) => {
      event.preventDefault();
      event.stopPropagation();
      resizeStart.current = {
        x: event.clientX,
        y: event.clientY,
        width: geometry.width,
        height: geometry.height,
      };
      setInteracting("resize");
    },
    [geometry.width, geometry.height],
  );

  useEffect(() => {
    if (!interacting) return;

    function handlePointerMove(event: PointerEvent) {
      setGeometry((g) => {
        if (interacting === "drag") {
          return clampGeometry({
            ...g,
            x: event.clientX - dragOffset.current.x,
            y: event.clientY - dragOffset.current.y,
          });
        }
        const deltaX = event.clientX - resizeStart.current.x;
        const deltaY = event.clientY - resizeStart.current.y;
        return {
          ...g,
          width: Math.max(
            MIN_WIDTH,
            Math.min(resizeStart.current.width + deltaX, window.innerWidth - g.x - MARGIN),
          ),
          height: Math.max(
            MIN_HEIGHT,
            Math.min(resizeStart.current.height + deltaY, window.innerHeight - g.y - MARGIN),
          ),
        };
      });
    }

    function handlePointerUp() {
      setInteracting(null);
      setGeometry((g) => {
        persist(g);
        return g;
      });
    }

    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp, { once: true });
    return () => {
      document.body.style.userSelect = "";
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [interacting, persist]);

  return { geometry, interacting, startDrag, startResize };
}
