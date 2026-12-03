'use client';

import { useLayoutEffect, type RefObject } from 'react';

export function useWebsiteChatMobileViewport(enabled: boolean, layer: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const node = layer.current;
    if (!enabled || !node) return;
    const html = document.documentElement, body = document.body;
    const scroll = { top: window.scrollY, left: window.scrollX };
    const previous = { html: html.style.overflow, overscroll: html.style.overscrollBehavior,
      body: { overflow: body.style.overflow, position: body.style.position, top: body.style.top,
        left: body.style.left, width: body.style.width } };
    html.style.overflow = 'hidden'; html.style.overscrollBehavior = 'none';
    Object.assign(body.style, { overflow: 'hidden', position: 'fixed', top: `${-scroll.top}px`,
      left: `${-scroll.left}px`, width: '100%' });
    const viewport = window.visualViewport;
    let frame = 0;
    let sampleUntil = 0;
    const update = () => {
      node.style.setProperty('--website-chat-viewport-height', `${Math.max(1, Math.round(viewport?.height ?? window.innerHeight))}px`);
      node.style.setProperty('--website-chat-viewport-top', `${Math.max(0, Math.round(viewport?.offsetTop ?? 0))}px`);
      const keyboard = Math.max(0, window.innerHeight - (viewport?.height ?? window.innerHeight) - (viewport?.offsetTop ?? 0));
      node.style.setProperty('--cp-mobile-keyboard-inset', `${keyboard}px`);
    };
    // Follow WebKit's focus/keyboard animation between visual viewport events.
    const sample = () => {
      frame = 0;
      update();
      if (performance.now() < sampleUntil) frame = window.requestAnimationFrame(sample);
    };
    const focusChanged = () => {
      sampleUntil = performance.now() + 450;
      update();
      if (!frame) frame = window.requestAnimationFrame(sample);
    };
    update();
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !node.contains(event.target as Node)) return;
      const controls = Array.from(node.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled):not([hidden]), textarea:not(:disabled), a[href], [tabindex="0"]'))
        .filter(element => element.getClientRects().length > 0);
      const next = event.shiftKey ? controls.at(-1) : controls[0];
      if (next && document.activeElement === (event.shiftKey ? controls[0] : controls.at(-1))) {
        event.preventDefault(); next.focus({ preventScroll: true });
      }
    };
    node.addEventListener('keydown', trapFocus);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update);
    window.addEventListener('orientationchange', update);
    node.addEventListener('focusin', focusChanged);
    node.addEventListener('focusout', focusChanged);
    viewport?.addEventListener('resize', update);
    viewport?.addEventListener('scroll', update);
    node.querySelector<HTMLButtonElement>('[data-chat-close]')?.focus({ preventScroll: true });
    return () => {
      window.cancelAnimationFrame(frame);
      node.removeEventListener('keydown', trapFocus);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update);
      window.removeEventListener('orientationchange', update);
      node.removeEventListener('focusin', focusChanged);
      node.removeEventListener('focusout', focusChanged);
      viewport?.removeEventListener('resize', update);
      viewport?.removeEventListener('scroll', update);
      const activeElement = document.activeElement;
      if (activeElement instanceof HTMLElement && node.contains(activeElement)) activeElement.blur();
      html.style.overflow = previous.html; html.style.overscrollBehavior = previous.overscroll;
      Object.assign(body.style, previous.body);
      window.scrollTo({ top: scroll.top, left: scroll.left, behavior: 'instant' });
    };
  }, [enabled, layer]);
}
