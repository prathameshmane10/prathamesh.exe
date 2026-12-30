import { DeploymentDiagram } from './DeploymentDiagram'
import { profile } from '../content/profile'
import type { OpenDetail, Project } from '../content/types'

export function Hero({ projects, onOpen }: { projects: readonly Project[]; onOpen: OpenDetail }) {
  return (
    <section className="hero" id="overview" tabIndex={-1} aria-labelledby="hero-name">
      <div>
        <small className="eyebrow">{profile.role} · {profile.location}</small>
        <h1 id="hero-name">
          {profile.nameLines.map((line, index) => (
            <span className="name-line" key={line}>
              {line}{index === profile.nameLines.length - 1 && <span className="hero-period">.</span>}
            </span>
          ))}
        </h1>
        <p>{profile.introduction}</p>
        <div className="actions">
          <a className="btn dark" href="#work">Explore work　↓</a>
          <a className="btn" href="#labs">Read lab log</a>
        </div>
      </div>
      <DeploymentDiagram projects={projects} onOpen={onOpen} />
    </section>
  )
}
