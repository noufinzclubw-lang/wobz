/**
 * A phone frame drawn in CSS around an app screenshot from /public/screens.
 * Screenshots: portrait, about 540 x 1170, status bar cropped or not, both work
 * (the image is cover-fitted from the top).
 */
export function PhoneMockup({ src, alt, className = '', priority = false }: { src: string; alt: string; className?: string; priority?: boolean }) {
  return (
    <div className={`relative aspect-[9/19] rounded-[2.2rem] border border-white/15 bg-[#05070d] p-[7px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] ${className}`}>
      <div aria-hidden className="absolute left-1/2 top-[11px] z-10 h-[6px] w-[28%] -translate-x-1/2 rounded-full bg-black/80" />
      <div className="relative h-full w-full overflow-hidden rounded-[1.8rem] bg-white pt-[22px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} width={540} height={1140} loading={priority ? 'eager' : 'lazy'} decoding="async" className="h-full w-full object-cover object-top" />
      </div>
    </div>
  );
}
