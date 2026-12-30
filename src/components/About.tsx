import { profile } from '../content/profile'
import { SectionHeading } from './SectionHeading'

export function About({ onContact }: { onContact: (trigger: Element) => void }) {
  return (
    <section id="about" tabIndex={-1} aria-labelledby="about-title">
      <SectionHeading id="about-title">About me</SectionHeading>
      <p>{profile.about}</p>
      <button className="btn dark" type="button" aria-haspopup="dialog" onClick={(event) => onContact(event.currentTarget)}>
        Get in touch ↗
      </button>
    </section>
  )
}
