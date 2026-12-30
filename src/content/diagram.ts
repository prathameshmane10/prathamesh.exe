import type { DiagramLayer } from './types'

export const diagram = {
  label: 'Interactive deployment stack',
  projectId: 'anvayaa-digital',
  projectLabel: 'Explore the Anvayaa deployment',
  layers: [
    {
      id: 'source',
      label: '01 SOURCE',
      category: '01 / Source',
      title: 'GitHub',
      offset: 90,
      color: '#fafaf5',
      icon: 'source',
      paragraphs: ['The Anvayaa site uses dev as its production branch. Pushing a change there triggers the connected Cloudflare build.'],
    },
    {
      id: 'build',
      label: '02 BUILD',
      category: '02 / Build',
      title: 'Cloudflare Builds',
      offset: 184,
      color: '#ff652c',
      icon: 'build',
      paragraphs: ['The build runs npm run build to generate the static assets in dist. The deployment command is npx wrangler deploy.'],
    },
    {
      id: 'deploy',
      label: '03 DEPLOY',
      category: '03 / Runtime',
      title: 'Cloudflare Workers',
      offset: 278,
      color: '#a6ada9',
      icon: 'runtime',
      paragraphs: ['The Worker serves the built website and handles POST requests to /api/enquiry. The form sends a submission identifier so retries can be recognised.'],
    },
  ] satisfies readonly DiagramLayer[],
}
