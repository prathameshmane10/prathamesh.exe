export function SectionHeading({ id, children }: { id: string; children: string }) {
  return <h2 id={id}>{children}<span className="accent">.</span></h2>
}
