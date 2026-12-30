import { useRef, useState } from 'react'
import { About } from './components/About'
import { ContactForm } from './components/ContactForm'
import { DetailDialog } from './components/DetailDialog'
import { Hero } from './components/Hero'
import { LabLog } from './components/LabLog'
import { ProfileNav } from './components/ProfileNav'
import { Projects } from './components/Projects'
import { learningTracks } from './content/learning'
import { profile } from './content/profile'
import { projects } from './content/projects'
import type { Detail, OpenDetail } from './content/types'

const name = profile.nameLines.join(' ')
const resume: Detail = {
  category: 'Résumé preview',
  title: name,
  paragraphs: [
    `${profile.role} · ${profile.location}`,
    profile.skills.map(({ label, items }) => `${label} — ${items.join(', ')}`).join('\n'),
    ...(profile.resumePath ? [] : ['The downloadable résumé and employment dates will be added after review.']),
  ],
  links: profile.resumePath ? [{ label: 'Download résumé (PDF)', href: profile.resumePath }] : [],
}

export function App() {
  const [modal, setModal] = useState<Detail | 'contact' | null>(null)
  const returnFocus = useRef<Element | null>(null)
  const menuToggle = useRef<HTMLButtonElement>(null)

  const openDetail: OpenDetail = (detail, trigger) => {
    returnFocus.current = trigger
    setModal(detail)
  }

  function openContact(trigger: Element) {
    returnFocus.current = trigger
    setModal('contact')
  }

  function closeDialog() {
    setModal(null)
    const trigger = returnFocus.current
    if ((trigger instanceof HTMLElement || trigger instanceof SVGElement) && trigger.getClientRects().length) {
      trigger.focus({ preventScroll: true })
    } else {
      menuToggle.current?.focus({ preventScroll: true })
    }
  }

  return (
    <>
      <ProfileNav
        menuToggle={menuToggle}
        onResume={(trigger) => openDetail(resume, trigger)}
        onContact={openContact}
      />
      <main>
        <Hero projects={projects} onOpen={openDetail} />
        <Projects projects={projects} onOpen={openDetail} />
        <LabLog tracks={learningTracks} onOpen={openDetail} />
        <About onContact={openContact} />
      </main>
      <footer>
        <small>{name}</small>
        <a href="#overview">Back to top ↑</a>
      </footer>
      <DetailDialog modal={modal} onClose={closeDialog}>
        {modal === 'contact' && <ContactForm contact={profile.contact} />}
      </DetailDialog>
    </>
  )
}
