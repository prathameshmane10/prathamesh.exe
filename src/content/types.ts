export interface Link {
  label: string
  href: string
}

export interface Detail {
  category: string
  title: string
  paragraphs: readonly string[]
  links?: readonly Link[]
}

export type OpenDetail = (detail: Detail, trigger: Element) => void

export interface Project extends Detail {
  id: string
  summary: string
  icon: string
  iconTone: 'orange' | 'violet'
  tags: readonly string[]
  cardTitle?: string
}

export interface DiagramLayer extends Detail {
  id: string
  label: string
  offset: number
  color: string
  icon: 'source' | 'build' | 'runtime'
}

export interface Highlight {
  id: string
  day: number
  title: string
  note: string
}

export interface LearningTrack {
  id: string
  title: string
  label: string
  totalDays: number
  completedDays: number
  visibleHighlights: number
  highlights: readonly Highlight[]
}
