"use client";
// src/hooks/use-hover-panel.ts
// A panel that opens on hover, on keyboard focus or pinned by a button (touch screens have no
// hover), and closes with Escape.
import { useState, type FocusEvent, type KeyboardEvent } from "react";

export function useHoverPanel() {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  const isOpen = !isDismissed && (isHovered || isFocused || isPinned);

  const triggerProps = {
    onMouseEnter: () => {
      setIsDismissed(false);
      setIsHovered(true);
    },
    onMouseLeave: () => setIsHovered(false),
    onFocus: () => {
      setIsDismissed(false);
      setIsFocused(true);
    },
    onBlur: (event: FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setIsFocused(false);
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.key !== "Escape") return;
      setIsPinned(false);
      setIsDismissed(true);
    },
  };

  function togglePinned() {
    setIsDismissed(false);
    setIsPinned((pinned) => !pinned);
  }

  return { isOpen, isPinned, triggerProps, togglePinned };
}
