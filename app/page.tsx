import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Footer } from '@/components/Footer';
import { Forms } from '@/components/Forms';
import { JsonLd } from '@/components/JsonLd';
import { Nav, SkipLink } from '@/components/Nav';
import { ScrollStory } from '@/components/ScrollStory';
import { Faq, HowItWorks, Reels, WhatIs, WhyWobz } from '@/components/Sections';
import { REELS } from '@/lib/config';

export default function Home() {
  // Checked at build time: a reel plays its .mp4 only if the file is really there.
  const hasVideo = REELS.map((r) => existsSync(join(process.cwd(), 'public', r.video)));

  return (
    <>
      <JsonLd />
      <SkipLink />
      <Nav />
      <main id="main" tabIndex={-1} className="outline-none">
        <div id="top" />
        <ScrollStory />
        <WhatIs />
        <HowItWorks />
        <Reels hasVideo={hasVideo} />
        <WhyWobz />
        <Faq />
        <Forms />
      </main>
      <Footer />
    </>
  );
}
