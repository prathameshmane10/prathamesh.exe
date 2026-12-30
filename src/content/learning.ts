import type { LearningTrack } from './types.ts'

export function prepareTrack(track: LearningTrack) {
  const { id, totalDays, completedDays, visibleHighlights, highlights } = track

  if (!Number.isSafeInteger(totalDays) || totalDays < 1 ||
      !Number.isSafeInteger(completedDays) || completedDays < 0 || completedDays > totalDays ||
      !Number.isSafeInteger(visibleHighlights) || visibleHighlights < 0) {
    throw new Error(`Invalid day counts in learning track "${id}".`)
  }

  const ids = new Set<string>()
  for (const highlight of highlights) {
    if (!highlight.id || ids.has(highlight.id) || !Number.isSafeInteger(highlight.day) ||
        highlight.day < 1 || highlight.day > completedDays) {
      throw new Error(`Invalid or duplicate highlight "${highlight.id}" in learning track "${id}".`)
    }
    ids.add(highlight.id)
  }

  const sorted = [...highlights].sort((left, right) => right.day - left.day)
  return {
    ...track,
    percentage: Math.round((completedDays / totalDays) * 100),
    recent: sorted.slice(0, visibleHighlights),
    earlier: sorted.slice(visibleHighlights),
  }
}

const tracks: readonly LearningTrack[] = [
  {
    id: '100-days-of-aws',
    title: '100 Days of AWS',
    label: 'AWS',
    totalDays: 100,
    completedDays: 18,
    visibleHighlights: 3,
    highlights: [
      {
        id: 'ec2-read-only',
        day: 18,
        title: 'Read-only EC2 console policy',
        note: 'I created an IAM policy for inspecting EC2 resources. The key distinction is between describing an instance and changing its state.',
      },
      {
        id: 'iam-group',
        day: 17,
        title: 'Create an IAM group',
        note: 'I created iamgroup_james to group users who need the same permissions. A new group grants no permissions by itself.',
      },
      {
        id: 'iam-user',
        day: 16,
        title: 'Create an IAM user',
        note: 'I created an IAM user and explored how identity and permissions are managed separately.',
      },
      {
        id: 'ebs-snapshot',
        day: 15,
        title: 'Snapshot an EBS volume',
        note: 'I created a point-in-time snapshot of an EBS volume. A snapshot can be used to create a replacement volume.',
      },
      {
        id: 'ec2-ami',
        day: 13,
        title: 'Create an AMI',
        note: 'I captured an EC2 instance as a reusable machine image.',
      },
      {
        id: 's3-versioning',
        day: 4,
        title: 'Enable S3 versioning',
        note: 'I enabled versioning to preserve earlier versions of objects in the bucket.',
      },
    ],
  },
]

export const learningTracks = tracks.map(prepareTrack)
