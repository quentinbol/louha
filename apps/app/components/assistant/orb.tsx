"use client";

import { type OrbState, ThinkingOrb } from "thinking-orbs";

interface OrbProps {
  state: OrbState;
  /** Display size in px; drawn with the 64 px preset. */
  size: number;
  paused?: boolean;
}

/** Pinned to dark dots: the app is light only, whatever the OS theme. */
export function Orb({ state, size, paused }: OrbProps) {
  return (
    <ThinkingOrb
      state={state}
      size={64}
      theme="light"
      paused={paused}
      aria-hidden
      style={{ width: size, height: size }}
    />
  );
}
