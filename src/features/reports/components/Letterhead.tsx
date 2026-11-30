import './reports.css';

interface Props {
  /** Parcel Service subtitle (tripsheet prints). */
  subtitle?: string;
  /** Hidden on screen, shown only when printing (individual / cross PDF). */
  printOnly?: boolean;
}

/** The legacy print letterhead (the logo image has no asset in this project). */
export function Letterhead({ subtitle, printOnly = false }: Props) {
  return (
    <header className={`letterhead${printOnly ? ' letterhead--print-only' : ''}`}>
      <h2 className="letterhead__name">PARAS ROADLINES</h2>
      {subtitle && <div className="letterhead__sub">{subtitle}</div>}
      <div>GSTIN: 29DLJPP1094Q1Z4</div>
      <div>Shop NO.9/10, Karanjimath Complex,Raviwar Peth,Belgavi</div>
      <div>Mobile Number :- 9148598355, 9945390155</div>
    </header>
  );
}
