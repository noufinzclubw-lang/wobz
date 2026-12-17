import type { Metadata } from 'next';
import FrameExporter from './FrameExporter';

// Internal tool: never indexed (robots.txt also blocks /render/).
export const metadata: Metadata = {
  title: 'Wobz frame exporter',
  robots: { index: false, follow: false },
};

export default function RenderPage() {
  return <FrameExporter />;
}
