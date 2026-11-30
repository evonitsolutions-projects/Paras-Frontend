import qrcode from 'qrcode-generator';

/** Level-H QR code as inline SVG (qrcode-generator is ~20 KB, no canvas needed, so it prints crisply). */
export function QrCode({ text, size = 70 }: { text: string; size?: number }) {
  const qr = qrcode(0, 'H');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return (
    <svg role="img" aria-label="QR code" width={size} height={size} viewBox={`-2 -2 ${n + 4} ${n + 4}`} shapeRendering="crispEdges" className="parcel-receipt__qr">
      <rect x="-2" y="-2" width={n + 4} height={n + 4} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}
