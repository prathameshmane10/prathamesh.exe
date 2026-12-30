import { useState } from 'react'
import type { prepareTrack } from '../content/learning'
import type { Highlight, OpenDetail } from '../content/types'
import { SectionHeading } from './SectionHeading'

type Track = ReturnType<typeof prepareTrack>

function LabEntry({ entry, label, onOpen }: { entry: Highlight; label: string; onOpen: OpenDetail }) {
  return (
    <button type="button" className="entry" aria-haspopup="dialog" onClick={(event) => onOpen({
      category: `${label} / Day ${entry.day}`,
      title: entry.title,
      paragraphs: [entry.note],
    }, event.currentTarget)}>
      <small>Day {String(entry.day).padStart(2, '0')}</small>
      {entry.title}
      <span aria-hidden="true">↗</span>
    </button>
  )
}

function LabTrack({ track, onOpen }: { track: Track; onOpen: OpenDetail }) {
  const [expanded, setExpanded] = useState(false)
  const titleId = `${track.id}-title`
  const earlierId = `${track.id}-earlier`

  return (
    <div className="lab-track">
      <div className="row">
        <strong id={titleId}>{track.title}</strong>
        <small>{track.completedDays} / {track.totalDays} days</small>
      </div>
      <progress value={track.completedDays} max={track.totalDays} aria-labelledby={titleId} aria-valuetext={`${track.percentage}% complete`} />
      {track.recent.map((entry) => <LabEntry key={entry.id} entry={entry} label={track.label} onOpen={onOpen} />)}
      {track.earlier.length > 0 && (
        <>
          <div id={earlierId} hidden={!expanded}>
            {track.earlier.map((entry) => <LabEntry key={entry.id} entry={entry} label={track.label} onOpen={onOpen} />)}
          </div>
          <button className="btn" type="button" aria-expanded={expanded} aria-controls={earlierId} onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Show fewer ↑' : 'Earlier highlights ↓'}
          </button>
        </>
      )}
    </div>
  )
}

export function LabLog({ tracks, onOpen }: { tracks: readonly Track[]; onOpen: OpenDetail }) {
  return (
    <section id="labs" tabIndex={-1} aria-labelledby="lab-title">
      <SectionHeading id="lab-title">Lab log</SectionHeading>
      {tracks.map((track) => <LabTrack key={track.id} track={track} onOpen={onOpen} />)}
    </section>
  )
}
