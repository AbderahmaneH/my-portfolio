/** Slow, blurred colour fields: the light of the section, not decoration on top of it. */
export default function Aurora({ className = "" }: { className?: string }) {
  return (
    <div className={`aurora ${className}`} aria-hidden="true">
      <span className="aurora__b aurora__b--1" />
      <span className="aurora__b aurora__b--2" />
      <span className="aurora__b aurora__b--3" />
    </div>
  );
}
