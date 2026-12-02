'use client';
// Profile avatars: original symbols on brand colours — friendly, distinct, no faces (no real or realistic people).
// Stored on the account as user.image = "avatar:<id>", so they follow him to every device.
import { Bird, Coffee, Dumbbell, Flame, Leaf, Moon, Mountain, Music, Rocket, Sun, Waves, Zap, type LucideIcon } from 'lucide-react';
import { cx } from '@/components/ui/base';

export const AVATARS: { id: string; label: string; Icon: LucideIcon; bg: string; fg: string }[] = [
  { id: 'mountain', label: 'Mountain', Icon: Mountain, bg: '#ffb020', fg: '#1c1a26' },
  { id: 'sun', label: 'Sun', Icon: Sun, bg: '#ffd6c9', fg: '#1c1a26' },
  { id: 'leaf', label: 'Leaf', Icon: Leaf, bg: '#d4f5e4', fg: '#14532d' },
  { id: 'flame', label: 'Flame', Icon: Flame, bg: '#ff5a3c', fg: '#ffffff' },
  { id: 'rocket', label: 'Rocket', Icon: Rocket, bg: '#2f5bff', fg: '#ffffff' },
  { id: 'zap', label: 'Lightning', Icon: Zap, bg: '#b8e04a', fg: '#1c1a26' },
  { id: 'moon', label: 'Moon', Icon: Moon, bg: '#1c1a26', fg: '#ffb020' },
  { id: 'waves', label: 'Waves', Icon: Waves, bg: '#00a6a6', fg: '#ffffff' },
  { id: 'bird', label: 'Bird', Icon: Bird, bg: '#cdebff', fg: '#1c1a26' },
  { id: 'dumbbell', label: 'Dumbbell', Icon: Dumbbell, bg: '#ffefcc', fg: '#1c1a26' },
  { id: 'coffee', label: 'Coffee', Icon: Coffee, bg: '#e8d5c0', fg: '#3b2a1f' },
  { id: 'music', label: 'Music', Icon: Music, bg: '#e3eaff', fg: '#1d2650' },
];

export const avatarValue = (id: string) => `avatar:${id}`;
export const avatarId = (image?: string | null) => (image?.startsWith('avatar:') ? image.slice(7) : undefined);

/** His avatar, or his initial on a neutral circle if he hasn't picked one. */
export function Avatar({ image, name, size = 40, className }: { image?: string | null; name?: string | null; size?: number; className?: string }) {
  const a = AVATARS.find((x) => x.id === avatarId(image));
  // Signed in with Google: his own Google photo.
  if (!a && image && /^https:\/\//.test(image)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" width={size} height={size} referrerPolicy="no-referrer" className={cx('shrink-0 rounded-full object-cover ring-2 ring-card', className)} style={{ width: size, height: size }} data-avatar="photo" />;
  }
  return (
    <span className={cx('grid shrink-0 place-items-center rounded-full ring-2 ring-card', className)} style={{ width: size, height: size, background: a?.bg ?? 'var(--wash)', color: a?.fg ?? 'var(--ink)' }} aria-hidden="true" data-avatar={a?.id ?? 'initial'}>
      {a ? <a.Icon size={Math.round(size * 0.5)} strokeWidth={2.25} /> : <span className="font-display font-extrabold" style={{ fontSize: Math.round(size * 0.42) }}>{(name ?? '?').trim().charAt(0).toUpperCase() || '?'}</span>}
    </span>
  );
}

/** Pick one: a grid of round buttons (radio group, keyboard-friendly). */
export function AvatarPicker({ value, onChange, size = 52 }: { value?: string; onChange: (id: string) => void; size?: number }) {
  return (
    <div className="grid grid-cols-6 gap-2.5" role="radiogroup" aria-label="Choose your avatar" data-testid="avatar-picker">
      {AVATARS.map((a) => {
        const on = a.id === value;
        return (
          <button key={a.id} type="button" role="radio" aria-checked={on} aria-label={a.label} onClick={() => onChange(a.id)} data-testid={`avatar-${a.id}`}
            className={cx('tp-press grid place-items-center rounded-full p-0.5 transition-shadow', on ? 'ring-[3px] ring-ink ring-offset-2 ring-offset-card' : 'hover:ring-2 hover:ring-line-strong')}>
            <span className="grid place-items-center rounded-full" style={{ width: size, height: size, background: a.bg, color: a.fg }}>
              <a.Icon size={Math.round(size * 0.48)} strokeWidth={2.25} aria-hidden="true" />
            </span>
          </button>
        );
      })}
    </div>
  );
}
