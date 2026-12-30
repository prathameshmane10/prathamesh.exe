import type { Project } from './types'

export const projects: readonly Project[] = [
  {
    id: 'anvayaa-digital',
    category: 'Deployment',
    title: 'Anvayaa Digital',
    summary: 'How a push to the development branch deploys a React website and its enquiry API.',
    icon: '☁',
    iconTone: 'orange',
    tags: ['Cloudflare Workers', 'Wrangler', 'React'],
    paragraphs: [
      'I connected the GitHub repository to Cloudflare Builds. A push to dev runs npm run build and Wrangler deploys the resulting dist directory. The Worker also handles enquiries at /api/enquiry.',
      'One troubleshooting case involved an HTTP 503 response. I checked the Worker configuration and found CONTACT_FROM_EMAIL missing from the runtime settings.',
    ],
  },
  {
    id: 'event-management-crm',
    category: 'Backend',
    title: 'Searching vendor records',
    cardTitle: 'Event management CRM',
    summary: 'How I made vendor records searchable across names, categories and contact details.',
    icon: '⌘',
    iconTone: 'violet',
    tags: ['Node.js', 'MongoDB', 'Mongoose'],
    paragraphs: [
      'I built a reusable Mongoose plugin to combine searchable vendor fields into a lowercase searchText field. Save and update hooks refresh it when a record changes. Date fields are excluded so timestamps don’t clutter the results.',
    ],
  },
]
