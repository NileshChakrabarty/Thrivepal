// Shared by the photo comparison and the rules (pure, no browser APIs).
/** Do two photos of a spot line up? When the new photo's match with the start was measured (face landmarks or the
 *  framing print), that measurement is the answer. Older photos without one fall back to both scoring well. */
export function linedUp(start?: { capture: { alignmentScore?: number } }, now?: { capture: { alignmentScore?: number; alignMethod?: string } }): boolean {
  if (!start || !now) return false;
  const m = now.capture.alignMethod;
  if (m === 'landmarks' || m === 'frame') return (now.capture.alignmentScore ?? 0) >= 0.8;
  return (start.capture.alignmentScore ?? 0) >= 0.8 && (now.capture.alignmentScore ?? 0) >= 0.8;
}

