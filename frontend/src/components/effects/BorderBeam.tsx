export function BorderBeam() {
  return (
    <div className="absolute inset-0 rounded-xl overflow-hidden pointer-events-none">
      <div className="absolute inset-0 rounded-xl border-2 border-transparent [background:linear-gradient(var(--card),var(--card))_padding-box,linear-gradient(90deg,transparent,hsl(var(--primary)),transparent)_border-box] opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="absolute inset-[-2px] rounded-xl [background:linear-gradient(90deg,transparent,hsl(var(--primary)/0.5),transparent)] animate-border-beam" />
      </div>
    </div>
  );
}
