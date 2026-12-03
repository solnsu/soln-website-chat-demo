'use client';

import { useCallback, useLayoutEffect, useRef, useState } from "react";

export function readChatLayoutViewportHeight() {
  if (typeof window === 'undefined') return 0;
  return Math.max(1, Math.round(Math.max(window.innerHeight || 0, document.documentElement.clientHeight || 0)));
}

export function readChatKeyboardInset() {
  if (typeof window === 'undefined' || !window.visualViewport) return 0;
  const layout = readChatLayoutViewportHeight();
  return Math.max(0, Math.round(layout - Math.min(layout,
    Math.max(0, window.visualViewport.offsetTop) + window.visualViewport.height)));
}

const STORAGE_KEY_PREFIX = "soln:chat:keyboard-height:v1";
const MIN_KEYBOARD_HEIGHT = 120;

function readOrientation() {
  return window.innerWidth > window.innerHeight ? "landscape" : "portrait";
}

function readFallbackHeight() {
  if (typeof window === "undefined") return 300;
  const layoutHeight = readChatLayoutViewportHeight();
  const landscape = readOrientation() === "landscape";
  const minimum = landscape ? 180 : 240;
  const maximum = landscape ? 260 : 360;
  return Math.min(maximum, Math.max(minimum, Math.round(layoutHeight * 0.42)));
}

function buildStorageKey() {
  return `${STORAGE_KEY_PREFIX}:${readOrientation()}`;
}

function readStoredHeight() {
  if (typeof window === "undefined") return null;
  try {
    const height = Number(window.localStorage.getItem(buildStorageKey()));
    const maximum = readChatLayoutViewportHeight() * 0.65;
    return Number.isFinite(height) &&
      height >= MIN_KEYBOARD_HEIGHT &&
      height <= maximum
      ? Math.round(height)
      : null;
  } catch {
    return null;
  }
}

function storeHeight(height: number) {
  try {
    window.localStorage.setItem(buildStorageKey(), String(height));
  } catch {
    // Browser storage can be unavailable in privacy-restricted contexts.
  }
}

export function useChatMobileInputPanelHeight(input: {
  enabled: boolean;
  composer: HTMLElement | null;
  measureKeyboard: boolean;
}) {
  const [height, setHeight] = useState(
    () => readStoredHeight() || readFallbackHeight(),
  );
  const [keyboardInset, setKeyboardInset] = useState(0);
  const layoutViewportHeightRef = useRef(0);
  const [layoutHeight, setLayoutHeight] = useState(readChatLayoutViewportHeight);

  const captureKeyboardHeight = useCallback(() => {
    if (!input.enabled || !input.composer) return;
    const visualViewport = window.visualViewport;
    if (!visualViewport) return;

    const layoutHeight = readChatLayoutViewportHeight();
    setLayoutHeight(layoutHeight);
    setKeyboardInset(readChatKeyboardInset());
    if (document.activeElement !== input.composer) {
      layoutViewportHeightRef.current = Math.max(
        layoutViewportHeightRef.current,
        layoutHeight,
      );
      return;
    }

    // Keep the known panel height while the native keyboard is still animating.
    if (!input.measureKeyboard) return;
    const fullHeight = Math.max(layoutViewportHeightRef.current, layoutHeight);
    const measuredHeight = Math.round(
      fullHeight -
        visualViewport.height -
        Math.max(0, visualViewport.offsetTop),
    );
    if (
      measuredHeight < MIN_KEYBOARD_HEIGHT ||
      measuredHeight > fullHeight * 0.65
    ) {
      return;
    }

    layoutViewportHeightRef.current = fullHeight;
    setHeight((current) =>
      current === measuredHeight ? current : measuredHeight,
    );
    storeHeight(measuredHeight);
  }, [input.composer, input.enabled, input.measureKeyboard]);

  useLayoutEffect(() => {
    if (!input.enabled) return undefined;
    layoutViewportHeightRef.current = readChatLayoutViewportHeight();
    setHeight(readStoredHeight() || readFallbackHeight());
    captureKeyboardHeight();

    const visualViewport = window.visualViewport;
    let orientationFrame = 0;
    const handleViewportChange = () => captureKeyboardHeight();
    const handleOrientationChange = () => {
      layoutViewportHeightRef.current = 0;
      setKeyboardInset(0);
      if (orientationFrame) window.cancelAnimationFrame(orientationFrame);
      orientationFrame = window.requestAnimationFrame(() => {
        orientationFrame = 0;
        layoutViewportHeightRef.current = readChatLayoutViewportHeight();
        setHeight(readStoredHeight() || readFallbackHeight());
      });
    };

    visualViewport?.addEventListener("resize", handleViewportChange);
    window.addEventListener("orientationchange", handleOrientationChange);
    return () => {
      visualViewport?.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("orientationchange", handleOrientationChange);
      if (orientationFrame) window.cancelAnimationFrame(orientationFrame);
    };
  }, [captureKeyboardHeight, input.enabled]);

  return {
    captureKeyboardHeight,
    height,
    layoutHeight,
    keyboardInset,
  };
}
