import type { OpenDetail, Project } from '../content/types'
import { SectionHeading } from './SectionHeading'

export function Projects({ projects, onOpen }: { projects: readonly Project[]; onOpen: OpenDetail }) {
  return (
    <section id="work" tabIndex={-1} aria-labelledby="work-title">
      <SectionHeading id="work-title">Selected work</SectionHeading>
      <div className="cards">
        {projects.map((project) => (
          <article key={project.id} className="card">
            <div className="row"><b className={`icon ${project.iconTone}`} aria-hidden="true">{project.icon}</b><small>{project.category}　↗</small></div>
            <h3>
              <button className="card-trigger" type="button" aria-haspopup="dialog" onClick={(event) => onOpen(project, event.currentTarget)}>
                {project.cardTitle ?? project.title}
              </button>
            </h3>
            <p>{project.summary}</p>
            {project.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}
          </article>
        ))}
      </div>
    </section>
  )
}
