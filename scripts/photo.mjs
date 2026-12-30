import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'

const [input] = process.argv.slice(2)

if (process.argv.length !== 3 || !input) {
  console.error('Usage: npm run photo -- "/path/to/photo.jpg"')
  process.exitCode = 1
} else {
  const directory = new URL('../public/', import.meta.url)
  const temporary = new URL(`profile-${randomUUID()}.tmp`, directory)
  const output = new URL('profile.webp', directory)

  try {
    const image = await sharp(await readFile(input))
      .autoOrient()
      .resize(384, 384, { fit: 'cover', position: 'centre' })
      .webp({ quality: 86 })
      .toBuffer()

    await mkdir(directory, { recursive: true })
    await writeFile(temporary, image)
    await rename(temporary, output)
    console.log('Saved public/profile.webp (384 × 384).')
  } catch (error) {
    console.error('Could not prepare the photo.', error.message)
    process.exitCode = 1
  } finally {
    await rm(temporary, { force: true }).catch(() => {})
  }
}
