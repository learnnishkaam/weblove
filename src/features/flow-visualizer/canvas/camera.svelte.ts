import { listenToNativeZoom } from '../../mindmap/mindMap';

export interface CanvasBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface CameraTransform {
  tx: number;
  ty: number;
  s: number;
}

export interface FitOptions {
  padX?: number;
  padTop?: number;
  padBottom?: number;
  minScale?: number;
  maxScale?: number;
  alignX?: 'center' | 'left';
  minBoundW?: number;
  minBoundH?: number;
}

export interface ViewportCameraOptions {
  initial?: CameraTransform;
  minScale?: number;
  maxScale?: number;
  wheelSensitivity?: number;
  maxWheelDelta?: number;
  ignorePointerSelector?: string;
  onChange?: (cam: CameraTransform) => void;
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function computeFitTransform(
  bounds: CanvasBounds,
  vpW: number,
  vpH: number,
  opts: FitOptions = {}
): CameraTransform {
  const padX = opts.padX ?? 36;
  const padTop = opts.padTop ?? 36;
  const padBottom = opts.padBottom ?? 52;
  const minScale = opts.minScale ?? 0.3;
  const maxScale = opts.maxScale ?? 1.25;
  const alignX = opts.alignX ?? 'center';

  const bw = Math.max(opts.minBoundW ?? 160, bounds.maxX - bounds.minX);
  const bh = Math.max(opts.minBoundH ?? 120, bounds.maxY - bounds.minY);
  const availW = Math.max(120, vpW - padX * 2);
  const availH = Math.max(120, vpH - padTop - padBottom);

  const s = clamp(Math.min(availW / bw, availH / bh), minScale, maxScale);

  const tx =
    alignX === 'left'
      ? padX - bounds.minX * s
      : padX + (availW - bw * s) / 2 - bounds.minX * s;

  const ty = padTop + (availH - bh * s) / 2 - bounds.minY * s;

  return { tx, ty, s };
}

export function computeZoomTransform(
  cam: CameraTransform,
  factor: number,
  centerX: number,
  centerY: number,
  minScale = 0.3,
  maxScale = 2.4
): CameraTransform {
  const nextS = clamp(cam.s * factor, minScale, maxScale);
  const wx = (centerX - cam.tx) / cam.s;
  const wy = (centerY - cam.ty) / cam.s;

  return {
    s: nextS,
    tx: centerX - wx * nextS,
    ty: centerY - wy * nextS
  };
}

export function computePinchTransform(
  startCam: CameraTransform,
  startMid: { x: number; y: number },
  curMid: { x: number; y: number },
  startDist: number,
  curDist: number,
  minScale = 0.3,
  maxScale = 2.4
): CameraTransform {
  const safeStart = startDist || 1;
  const nextS = clamp(startCam.s * ((curDist || 1) / safeStart), minScale, maxScale);
  const wx = (startMid.x - startCam.tx) / startCam.s;
  const wy = (startMid.y - startCam.ty) / startCam.s;

  return {
    s: nextS,
    tx: curMid.x - wx * nextS,
    ty: curMid.y - wy * nextS
  };
}

export function createViewportCamera(options: ViewportCameraOptions = {}) {
  const minScale = options.minScale ?? 0.3;
  const maxScale = options.maxScale ?? 2.4;
  const wheelSensitivity = options.wheelSensitivity ?? 0.0016;
  const maxWheelDelta = options.maxWheelDelta ?? 120;
  const ignoreSelector = options.ignorePointerSelector ?? '[data-no-pan]';

  let cam = $state<CameraTransform>(options.initial ?? { tx: 24, ty: 24, s: 1 });
  let vpW = $state(800);
  let vpH = $state(440);
  let dragging = $state(false);
  let userMoved = false;

  let viewportEl: HTMLElement | null = null;
  const activePointers = new Map<number, { x: number; y: number }>();
  let dragStart = { px: 0, py: 0, tx: 0, ty: 0 };
  let pinchStartDist = 1;
  let pinchStartMid = { x: 0, y: 0 };
  let pinchStartCam: CameraTransform = { tx: 0, ty: 0, s: 1 };

  let rafId: number | null = null;

  let anim: {
    startAt: number;
    dur: number;
    from: CameraTransform;
    to: CameraTransform;
  } | null = null;

  function emitChange() {
    options.onChange?.(cam);
  }

  function cancelAnim() {
    anim = null;

    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function tickAnim(now: number) {
    if (!anim) {
      rafId = null;

      return;
    }

    const t = clamp((now - anim.startAt) / anim.dur, 0, 1);
    const e = easeInOutCubic(t);

    cam = {
      tx: lerp(anim.from.tx, anim.to.tx, e),
      ty: lerp(anim.from.ty, anim.to.ty, e),
      s: lerp(anim.from.s, anim.to.s, e)
    };
    emitChange();

    if (t < 1) {
      rafId = requestAnimationFrame(tickAnim);
    } else {
      anim = null;
      rafId = null;
    }
  }

  function animateTo(target: CameraTransform, dur = 260) {
    cancelAnim();

    if (dur <= 0 || typeof requestAnimationFrame === 'undefined') {
      cam = target;
      emitChange();

      return;
    }

    anim = {
      startAt: performance.now(),
      dur,
      from: { ...cam },
      to: target
    };
    rafId = requestAnimationFrame(tickAnim);
  }

  function fitToBounds(bounds: CanvasBounds, opts?: FitOptions, animate = true) {
    if (vpW <= 0 || vpH <= 0) return;

    userMoved = false;

    const target = computeFitTransform(bounds, vpW, vpH, {
      minScale,
      ...opts
    });

    animateTo(target, animate ? 260 : 0);
  }

  function zoomBy(factor: number, centerX?: number, centerY?: number, animate = false) {
    userMoved = true;
    const cx = centerX ?? vpW / 2;
    const cy = centerY ?? vpH / 2;
    const target = computeZoomTransform(cam, factor, cx, cy, minScale, maxScale);
    animateTo(target, animate ? 160 : 0);
  }

  function onWheel(e: WheelEvent) {
    if (!viewportEl) return;
    e.preventDefault();
    e.stopPropagation();

    const rect = viewportEl.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;

    // Ctrl/Meta + wheel (trackpad pinch) or normal wheel zooms smoothly toward cursor
    const delta = clamp(e.deltaY, -maxWheelDelta, maxWheelDelta);
    const mult = e.ctrlKey || e.metaKey ? 2.4 : 1;
    const factor = Math.exp(-delta * wheelSensitivity * mult);
    zoomBy(factor, cx, cy, false);
  }

  function onPointerDown(e: PointerEvent) {
    if (!viewportEl || e.button !== 0) return;

    const target = e.target instanceof Element ? e.target : null;

    if (target && ignoreSelector && target.closest(ignoreSelector)) return;

    cancelAnim();
    viewportEl.setPointerCapture?.(e.pointerId);

    const rect = viewportEl.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    activePointers.set(e.pointerId, { x: px, y: py });

    if (activePointers.size === 1) {
      dragging = true;
      dragStart = { px, py, tx: cam.tx, ty: cam.ty };
    } else if (activePointers.size === 2) {
      dragging = true;
      const pts = [...activePointers.values()];
      pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      pinchStartMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      pinchStartCam = { ...cam };
    }
  }

  function onPointerMove(e: PointerEvent) {
    if (!viewportEl || !activePointers.has(e.pointerId)) return;
    const rect = viewportEl.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    activePointers.set(e.pointerId, { x: px, y: py });

    if (activePointers.size === 1 && dragging) {
      const dx = px - dragStart.px;
      const dy = py - dragStart.py;

      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) userMoved = true;
      cam = {
        ...cam,
        tx: dragStart.tx + dx,
        ty: dragStart.ty + dy
      };
      emitChange();
    } else if (activePointers.size === 2) {
      userMoved = true;
      const pts = [...activePointers.values()];
      const curDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      const curMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      cam = computePinchTransform(
        pinchStartCam,
        pinchStartMid,
        curMid,
        pinchStartDist,
        curDist,
        minScale,
        maxScale
      );
      emitChange();
    }
  }

  function onPointerUp(e: PointerEvent) {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.delete(e.pointerId);
    viewportEl?.releasePointerCapture?.(e.pointerId);

    if (activePointers.size === 1) {
      const [pt] = [...activePointers.values()];
      dragStart = { px: pt.x, py: pt.y, tx: cam.tx, ty: cam.ty };
    } else if (activePointers.size === 0) {
      dragging = false;
    }
  }

  function attach(el: HTMLElement) {
    viewportEl = el;
    const rect = el.getBoundingClientRect();

    if (rect.width > 0 && rect.height > 0) {
      vpW = rect.width;
      vpH = rect.height;
    }

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            const box = entries[0]?.contentRect;

            if (box && box.width > 0 && box.height > 0) {
              vpW = box.width;
              vpH = box.height;
            }
          })
        : null;

    ro?.observe(el);

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerUp);

    let unlistenNativeZoom: (() => void) | null = null;
    let disposed = false;

    void listenToNativeZoom((factor) => {
      if (!disposed) zoomBy(factor, vpW / 2, vpH / 2, false);
    }).then((fn) => {
      if (disposed) {
        fn();
      } else {
        unlistenNativeZoom = fn;
      }
    });

    return () => {
      disposed = true;
      cancelAnim();
      ro?.disconnect();
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointercancel', onPointerUp);
      unlistenNativeZoom?.();
      viewportEl = null;
    };
  }

  return {
    get cam() {
      return cam;
    },
    get vpW() {
      return vpW;
    },
    get vpH() {
      return vpH;
    },
    get dragging() {
      return dragging;
    },
    get userMoved() {
      return userMoved;
    },
    get scalePercent() {
      return Math.round(cam.s * 100);
    },
    attach,
    fitToBounds,
    zoomBy,
    zoomIn: () => zoomBy(1.2, vpW / 2, vpH / 2, true),
    zoomOut: () => zoomBy(1 / 1.2, vpW / 2, vpH / 2, true),
    cancelAnim
  };
}
