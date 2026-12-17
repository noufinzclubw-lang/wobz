/**
 * Wobz logo, drawn from /public/brand/wobz-logo.svg.
 *
 * The SVG is used as a CSS mask filled with currentColor, so the logo takes the
 * text colour of its parent (light on the night background) whatever colour the
 * file itself is. Replace the file, keep the name. If your new logo has a different
 * shape, change LOGO_ASPECT (width / height of its viewBox).
 * A multi-colour logo would come out in one colour here; for that, swap the <span>
 * for an <img src={LOGO_SRC}>.
 */
export const LOGO_SRC = '/brand/wobz-logo.svg';
const LOGO_ASPECT = 649 / 247;

export function Logo({ className = '', title = 'Wobz' }: { className?: string; title?: string }) {
  const mask = `url(${LOGO_SRC}) center / contain no-repeat`;
  return (
    <span
      role="img"
      aria-label={title}
      className={`inline-block bg-current ${className}`}
      style={{ aspectRatio: String(LOGO_ASPECT), WebkitMask: mask, mask }}
    />
  );
}
