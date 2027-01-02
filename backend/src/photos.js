import { randomUUID } from 'node:crypto'

const BUCKET = 'pot-photos'
const MAX_PHOTOS = 3
const MAX_LENGTH = 200000
const PREFIX = 'data:image/jpeg;base64,'

// 받은 글자를 사진 파일로 바꾸기. 올릴 수 없는 사진이면 null
function toFile(photo) {
  if (typeof photo !== 'string' || photo.length > MAX_LENGTH || !photo.startsWith(PREFIX)) return null
  const file = Buffer.from(photo.slice(PREFIX.length), 'base64')
  const isJpeg = file[0] === 0xff && file[1] === 0xd8 && file[2] === 0xff
  return isJpeg ? file : null
}

export function checkPhotos(photos) {
  if (!Array.isArray(photos) || photos.length > MAX_PHOTOS) return `사진은 ${MAX_PHOTOS}장까지 올릴 수 있어요.`
  if (photos.some((photo) => toFile(photo) === null)) return '올릴 수 없는 사진이에요.'
  return null
}

export async function uploadPhotos(supabase, userId, photos) {
  const paths = []
  try {
    for (const photo of photos) {
      const path = `${userId}/${randomUUID()}.jpg`
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, toFile(photo), { contentType: 'image/jpeg' })
      if (error) throw error
      paths.push(path)
    }
  } catch (err) {
    await removePhotos(supabase, paths)
    throw err
  }
  return paths
}

export async function removePhotos(supabase, paths) {
  if (paths.length === 0) return
  const { error } = await supabase.storage.from(BUCKET).remove(paths)
  if (error) console.error('사진을 지우지 못했어요.', error)
}

export const photoUrl = (path) =>
  `${process.env.SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`