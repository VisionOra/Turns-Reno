import { useEffect, useRef } from 'react';
import QRCode from 'qrcode';

export default function QRCodeDisplay({ url }: { url: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current || !url) return;
    QRCode.toCanvas(canvasRef.current, url, {
      width: 220,
      margin: 2,
      color: { dark: '#1B4F72', light: '#FFFFFF' },
    });
  }, [url]);

  return (
    <div className="flex justify-center my-2">
      <canvas ref={canvasRef} className="rounded-xl shadow-sm" />
    </div>
  );
}
