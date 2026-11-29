import { useCallback, useLayoutEffect, useRef, useState } from "react";

const GAP = 8;
const MIN_HEIGHT = 144;
const MAX_SCREEN_SHARE = 0.4;
const POPPER_MODIFIERS = [{ name: "flip", enabled: false }];

type Placement = "bottom" | "top";
type Fit = { maxHeight: number; placement: Placement };

const screenHeight = () => {
  const { width, height, orientation } = window.screen;
  if (!orientation) return height;
  return orientation.type.startsWith("landscape")
    ? Math.min(width, height)
    : Math.max(width, height);
};

const safeAreaInsets = () => {
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:fixed;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)";
  document.body.append(probe);
  const { paddingTop, paddingBottom } = getComputedStyle(probe);
  probe.remove();
  return { top: parseFloat(paddingTop) || 0, bottom: parseFloat(paddingBottom) || 0 };
};

const visibleBounds = (nativeKeyboardHeight: number | undefined) => {
  const safeArea = safeAreaInsets();
  const layoutBottom = window.innerHeight - safeArea.bottom;
  if (nativeKeyboardHeight !== undefined) {
    return {
      top: safeArea.top,
      bottom:
        nativeKeyboardHeight > 0
          ? Math.min(window.innerHeight, screenHeight() - nativeKeyboardHeight)
          : layoutBottom,
    };
  }
  const viewport = window.visualViewport;
  if (!viewport) return { top: safeArea.top, bottom: layoutBottom };
  return {
    top: Math.max(safeArea.top, viewport.offsetTop),
    bottom: Math.min(layoutBottom, viewport.offsetTop + viewport.height),
  };
};

const measureFit = (anchor: HTMLElement, nativeKeyboardHeight: number | undefined): Fit => {
  const rect = anchor.getBoundingClientRect();
  const { top, bottom } = visibleBounds(nativeKeyboardHeight);
  const below = bottom - rect.bottom - GAP;
  const above = rect.top - top - GAP;
  const placement = below >= MIN_HEIGHT || below >= above ? "bottom" : "top";
  const space = placement === "bottom" ? below : above;
  const cap =
    (nativeKeyboardHeight === undefined ? window.innerHeight : screenHeight()) * MAX_SCREEN_SHARE;
  return { maxHeight: Math.round(Math.max(MIN_HEIGHT, Math.min(space, cap))), placement };
};

const centerSelected = (listbox: HTMLElement) => {
  const option = listbox.querySelector<HTMLElement>('[aria-selected="true"]');
  if (!option) return;
  listbox.scrollTop = option.offsetTop - (listbox.clientHeight - option.offsetHeight) / 2;
};

export function useFittedListbox(open: boolean, nativeKeyboardHeight: number | undefined) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const listboxRef = useRef<HTMLElement | null>(null);
  const followRef = useRef(true);
  const [fit, setFit] = useState<Fit>();

  const stopFollowing = useCallback(() => {
    followRef.current = false;
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    followRef.current = true;
    const anchor = anchorRef.current;
    anchor?.addEventListener("keydown", stopFollowing);
    anchor?.addEventListener("input", stopFollowing);
    return () => {
      anchor?.removeEventListener("keydown", stopFollowing);
      anchor?.removeEventListener("input", stopFollowing);
    };
  }, [open, stopFollowing]);

  useLayoutEffect(() => {
    if (!open) return;
    const update = (event?: Event) => {
      const anchor = anchorRef.current;
      if (!anchor || event?.target === listboxRef.current) return;
      const next = measureFit(anchor, nativeKeyboardHeight);
      setFit(prev =>
        prev?.maxHeight === next.maxHeight && prev.placement === next.placement ? prev : next,
      );
    };
    update();
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      viewport?.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open, nativeKeyboardHeight]);

  const maxHeight = fit?.maxHeight;

  useLayoutEffect(() => {
    if (open && followRef.current && listboxRef.current) centerSelected(listboxRef.current);
  }, [open, maxHeight]);

  const listboxCallbackRef = useCallback((node: HTMLElement | null) => {
    listboxRef.current = node;
    if (node && followRef.current) centerSelected(node);
  }, []);

  return {
    anchorRef,
    listboxProps: {
      ref: listboxCallbackRef,
      onPointerDown: stopFollowing,
      onWheel: stopFollowing,
      style: maxHeight === undefined ? undefined : { maxHeight },
    },
    popperProps: {
      placement: fit?.placement ?? "bottom",
      modifiers: POPPER_MODIFIERS,
    },
  };
}
