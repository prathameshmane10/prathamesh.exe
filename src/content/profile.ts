import type { Link } from './types'

interface Profile {
  nameLines: readonly string[]
  initials: string
  role: string
  location: string
  photoPath?: string
  introduction: string
  about: string
  skills: readonly { label: string; items: readonly string[] }[]
  resumePath?: string
  contact: { location: string; publicEmail?: string; links: readonly Link[] }
}

// Review these identity details before publishing. Only add links you want public.
export const profile: Profile = {
  nameLines: ['Prathamesh', 'Mane'],
  initials: 'PM',
  role: 'DevOps Engineer',
  location: 'Pune, India',
  photoPath: '/profile.webp',
  introduction: 'I automate deployments with GitLab CI, run web applications on Cloudflare, and document my daily AWS practice.',
  about: 'My background in Node.js helps me trace a deployment from the application code to the infrastructure it runs on. I work with GitLab CI and practise AWS and Terraform through hands-on labs. I keep this log to record what I tried and how I checked the result.',
  skills: [
    { label: 'Delivery', items: ['GitLab CI', 'Cloudflare Workers', 'Wrangler'] },
    { label: 'Backend', items: ['Node.js', 'Express', 'MongoDB'] },
    { label: 'Current practice', items: ['AWS', 'Terraform', 'DNS'] },
  ],
  contact: { location: 'Pune, Maharashtra · India', links: [] },
}
