// What each photo is for, and how to take it well. One place, used by the camera, the spot picker and My photos.
// A photo exists for one reason: a fair comparison weeks later — same spot, same framing, similar light.

export type Facing = 'user' | 'environment';
export interface ViewSpec {
  label: string;
  /** Short line under the label in the spot picker. */
  hint: string;
  /** The one instruction shown on the camera. */
  guide: string;
  /** Which camera opens first on a phone (laptops have one). */
  facing: Facing;
  /** Framed and lined up with face landmarks (otherwise by comparing the picture itself). */
  face: boolean;
  /** How far the head should be turned, in degrees either way: [min, max]. */
  yaw?: [number, number];
  /** Self-timer by default (seconds): spots he can't see while shooting. */
  timer: 0 | 3 | 5;
  /** Is this a progress photo of a spot (vs. a one-off for a question, like the bottle)? */
  tracking: boolean;
}

export const VIEWS: Record<string, ViewSpec> = {
  hairline: { label: 'Hairline', hint: 'Front, where it starts', guide: 'Face the camera. Push your hair back so the hairline shows.', facing: 'user', face: true, yaw: [0, 12], timer: 0, tracking: true },
  left_temple: { label: 'Temples', hint: 'The corners going back', guide: 'Turn your head to the right until your left temple faces the camera.', facing: 'user', face: true, yaw: [15, 45], timer: 0, tracking: true },
  crown: { label: 'Crown', hint: 'Top of the head', guide: 'Top of your head. Easiest if someone takes it — or hold the phone above your head and use the timer.', facing: 'environment', face: false, timer: 5, tracking: true },
  beard_left: { label: 'Left cheek', hint: 'Patchy side', guide: 'Turn your head to the right so your left cheek faces the camera.', facing: 'user', face: true, yaw: [15, 45], timer: 0, tracking: true },
  beard_right: { label: 'Right cheek', hint: 'Patchy side', guide: 'Turn your head to the left so your right cheek faces the camera.', facing: 'user', face: true, yaw: [15, 45], timer: 0, tracking: true },
  chin: { label: 'Chin', hint: 'Straight on', guide: 'Face the camera, chin slightly up.', facing: 'user', face: true, yaw: [0, 12], timer: 0, tracking: true },
  scalp_closeup: { label: 'Scalp close-up', hint: 'Flakes and redness', guide: 'Part your hair where it’s flaky. Hold the phone a hand’s width away, in good light.', facing: 'environment', face: false, timer: 0, tracking: true },
  closeup: { label: 'Close-up', hint: 'Flakes and redness', guide: 'Part your hair where it’s flaky. Hold the phone a hand’s width away, in good light.', facing: 'environment', face: false, timer: 0, tracking: false },
  bottle: { label: 'Bottle', hint: 'The label', guide: 'Label facing the camera, filling the frame.', facing: 'environment', face: false, timer: 0, tracking: false },
  pack: { label: 'Pack', hint: 'The front', guide: 'Front of the pack, filling the frame.', facing: 'environment', face: false, timer: 0, tracking: false },
  drain: { label: 'Drain', hint: 'Hair in the drain', guide: 'The drain, from straight above.', facing: 'environment', face: false, timer: 0, tracking: false },
};

export const viewSpec = (view?: string): ViewSpec => VIEWS[view ?? ''] ?? { label: (view ?? 'Photo').replace('_', ' '), hint: '', guide: 'Hold still.', facing: 'environment', face: false, timer: 0, tracking: false };

/** A progress photo is due about every 4 weeks; the next one is 4 weeks after the latest. */
export const PHOTO_EVERY_WEEKS = 4;
