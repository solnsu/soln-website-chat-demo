'use client';

import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { readChatKeyboardInset, useChatMobileInputPanelHeight } from './useChatMobileInputPanelHeight';

export function useChatMobileInputPanel({ enabled, composer, open, onOpenChange, scopeKey }: {
  enabled: boolean; composer: HTMLElement | null; open: boolean;
  onOpenChange: (open: boolean) => void; scopeKey?: string | null;
}) {
  const [keyboardTransition, setKeyboardTransition] = useState(false);
  const panel = useChatMobileInputPanelHeight({ enabled, composer, measureKeyboard: !keyboardTransition });
  const resetTransition = useCallback(() => setKeyboardTransition(false), []);
  useEffect(resetTransition, [enabled, scopeKey, resetTransition]);

  useEffect(() => {
    if (!keyboardTransition || !enabled) return;
    if (!window.visualViewport) { setKeyboardTransition(false); return; }
    let frame = 0, lastInset = -1, stableFrames = 0;
    const check = () => {
      const inset = readChatKeyboardInset();
      if (inset >= panel.height - 1) { setKeyboardTransition(false); return; }
      stableFrames = inset > 120 && Math.abs(inset - lastInset) <= 1 ? stableFrames + 1 : 0;
      if (stableFrames >= 6) { setKeyboardTransition(false); return; }
      lastInset = inset;
      frame = window.requestAnimationFrame(check);
    };
    const timer = window.setTimeout(() => setKeyboardTransition(false), 700);
    frame = window.requestAnimationFrame(check);
    return () => { window.cancelAnimationFrame(frame); window.clearTimeout(timer); };
  }, [enabled, keyboardTransition, panel.height]);

  const focusComposer = () => {
    if (!enabled) return;
    if (open) setKeyboardTransition(true);
    onOpenChange(false);
  };
  const changeOpen = (nextOpen: boolean) => {
    if (!enabled) return;
    if (nextOpen) {
      panel.captureKeyboardHeight();
      setKeyboardTransition(false);
      composer?.blur();
    }
    onOpenChange(nextOpen);
  };
  return { ...panel, focusComposer, changeOpen, resetTransition,
    reserving: enabled && (open || keyboardTransition),
    style: {
      '--tenant-chat-input-panel-height': `${panel.height}px`,
      '--tenant-chat-layout-height': `${panel.layoutHeight}px`,
      '--soln-chat-keyboard-inset': `${panel.keyboardInset}px`,
    } as CSSProperties,
  };
}
