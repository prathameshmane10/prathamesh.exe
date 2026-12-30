import { useId } from 'react'
import { diagram } from '../content/diagram'
import type { DiagramLayer, OpenDetail, Project } from '../content/types'

const icons: Record<DiagramLayer['icon'], React.ReactNode> = {
  source: <path d="M-15 -13L-30 0 -15 13M15 -13L30 0 15 13M6 -23L-6 23" />,
  build: <><path d="M-30 0H30" /><circle r="8" /><circle cx="-29" r="7" /><circle cx="29" r="7" /></>,
  runtime: <path d="M-20 14C-40 12 -37 -10 -20 -10C-14 -33 14 -28 17 -12C39 -13 38 14 21 14Z" />,
}

export function DeploymentDiagram({ projects, onOpen }: { projects: readonly Project[]; onOpen: OpenDetail }) {
  const id = useId()
  const gridId = `${id}-grid`
  const plateId = `${id}-plate`
  const project = projects.find(({ id }) => id === diagram.projectId)

  return (
    <div className="figure">
      <svg viewBox="0 0 490 392" role="group" aria-label={diagram.label}>
        <defs>
          <pattern id={gridId} width="28" height="14" patternUnits="userSpaceOnUse">
            <path d="M0 7L14 0 28 7 14 14Z" fill="none" stroke="#242521" strokeOpacity=".17" strokeWidth=".65" />
          </pattern>
          <g id={plateId} stroke="#2b2b26" strokeWidth="1.35" strokeLinejoin="round">
            <path d="M80 0L210 65 340 0V20L210 85 80 20Z" fill="currentColor" />
            <path d="M210 65V85L340 20V0Z" fill="black" opacity=".22" />
            <path d="M80 0L210 -65 340 0 210 65Z" fill="currentColor" />
            <path d="M80 0L210 -65 340 0 210 65Z" fill={`url(#${gridId})`} />
            <path d="M94 14l30 15m-30 -10l30 15" stroke="#242420" strokeWidth="2" />
            <path d="M305 28l19 -9" stroke="white" strokeWidth="4" />
          </g>
        </defs>
        <path d="M80 92V305M340 92V305M210 32V365M145 122V330M275 122V330" stroke="#888" strokeDasharray="4 5" />
        <path d="M80 302L210 237 340 302 210 367Z" fill="#deded6" />
        <g fontFamily="monospace" fontSize="12">
          {[...diagram.layers].sort((left, right) => right.offset - left.offset).map((layer) => (
            <g
              key={layer.id}
              className="layer"
              role="button"
              tabIndex={0}
              aria-label={`${layer.label} · ${layer.title}`}
              aria-haspopup="dialog"
              onClick={(event) => onOpen(layer, event.currentTarget)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  if (!event.repeat) onOpen(layer, event.currentTarget)
                }
              }}
            >
              <g transform={`translate(0 ${layer.offset})`} color={layer.color}>
                <use href={`#${plateId}`} />
                <g transform="matrix(1 .5 -1 .5 210 0)" fill="none" stroke="#20211f" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
                  {icons[layer.icon]}
                </g>
                <path d="M312 -14l35 -22h23" fill="none" stroke="#555" />
                <circle cx="312" cy="-14" r="3" />
                <text x="377" y="-32">{layer.label}</text>
              </g>
            </g>
          ))}
        </g>
      </svg>
      {project && (
        <button type="button" aria-haspopup="dialog" onClick={(event) => onOpen(project, event.currentTarget)}>
          ＋ {diagram.projectLabel}
        </button>
      )}
    </div>
  )
}
