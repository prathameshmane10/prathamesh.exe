import { useEffect, useState } from 'react'
import type { RefObject } from 'react'
import { profile } from '../content/profile'

const sections = [
  { id: 'overview', label: 'Overview' },
  { id: 'work', label: 'Work' },
  { id: 'labs', label: 'Lab log' },
  { id: 'about', label: 'About' },
] as const

interface Props {
  menuToggle: RefObject<HTMLButtonElement | null>
  onResume: (trigger: Element) => void
  onContact: (trigger: Element) => void
}

export function ProfileNav({ menuToggle, onResume, onContact }: Props) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<string>('overview')
  const [failedPhoto, setFailedPhoto] = useState<string>()

  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 780px)')
    const elements = sections.map(({ id }) => document.getElementById(id)!)

    function markActive() {
      const cutoff = window.innerHeight / 2
      const visible = elements.filter((section) => section.getBoundingClientRect().top <= cutoff)
      const atBottom = Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight
      const hash = window.location.hash.slice(1)
      const requested = elements.find((section) => section.id === hash)
      if (atBottom && window.scrollY > 0) {
        if (requested && requested.getBoundingClientRect().top > 0) {
          setActive(requested.id)
        } else {
          setActive('about')
        }
        return
      }
      setActive(visible.at(-1)?.id ?? 'overview')
    }

    function closeMenuOnResize() {
      if (!mobile.matches) setOpen(false)
    }

    const resizeObserver = new ResizeObserver(markActive)
    for (const section of elements) resizeObserver.observe(section)
    window.addEventListener('scroll', markActive, { passive: true })
    window.addEventListener('resize', markActive)
    window.addEventListener('hashchange', markActive)
    mobile.addEventListener('change', closeMenuOnResize)
    markActive()

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('scroll', markActive)
      window.removeEventListener('resize', markActive)
      window.removeEventListener('hashchange', markActive)
      mobile.removeEventListener('change', closeMenuOnResize)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    function onEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      menuToggle.current?.focus()
    }
    document.addEventListener('keydown', onEscape)
    return () => document.removeEventListener('keydown', onEscape)
  }, [open, menuToggle])

  function followSection(id: string) {
    setOpen(false)
    document.getElementById(id)?.focus({ preventScroll: true })
  }

  const hasPhoto = profile.photoPath && failedPhoto !== profile.photoPath

  return (
    <header className={open ? 'profile-sidebar is-open' : 'profile-sidebar'}>
      <a className="brand" href="#overview" onClick={() => followSection('overview')}>
        <span className="avatar" aria-hidden="true">
          {hasPhoto ? (
            <img src={profile.photoPath} alt="" width="92" height="92" onError={() => setFailedPhoto(profile.photoPath)} />
          ) : profile.initials}
        </span>
        {profile.nameLines.join(' ')}
      </a>
      <small className="profile-role">{profile.role}</small>
      <button
        className="menu-toggle"
        type="button"
        ref={menuToggle}
        aria-expanded={open}
        aria-controls="profile-navigation profile-contact"
        onClick={() => setOpen(!open)}
      >
        {open ? 'Close ×' : 'Menu ☰'}
      </button>
      <nav id="profile-navigation" aria-label="Portfolio">
        {sections.map(({ id, label }) => (
          <a
            key={id}
            href={`#${id}`}
            className={active === id ? 'current' : undefined}
            aria-current={active === id ? 'location' : undefined}
            onClick={() => followSection(id)}
          >
            {label}
          </a>
        ))}
        <button type="button" aria-haspopup="dialog" onClick={(event) => {
          setOpen(false)
          onResume(event.currentTarget)
        }}>Résumé ↗</button>
      </nav>
      <button
        type="button"
        id="profile-contact"
        className="btn dark"
        aria-haspopup="dialog"
        onClick={(event) => {
          setOpen(false)
          onContact(event.currentTarget)
        }}
      >Contact ↗</button>
    </header>
  )
}
