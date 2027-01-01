// 캡처를 AI가 읽기 좋은 크기로 바꿉니다. 세로로 긴 캡처는 글자가 작아지지 않게 겹쳐서 자릅니다.
const WIDTH = 1280
export const MAX_SLICES = 8
const MAX_TOTAL = 4_000_000 // 배포한 서버가 한 번에 받는 크기(4.5MB)보다 조금 작게 보냅니다.

export async function toSlices(files) {
  const slices = [] // 잘라 낸 그림(canvas)
  for (const file of files) {
    const image = await createImageBitmap(file)
    const scale = Math.min(1, WIDTH / image.width)
    const width = Math.round(image.width * scale)
    const step = Math.round(width * 1.8) // 한 조각에서 새로 보이는 높이
    const overlap = Math.round(width * 0.4) // 상품 한 줄이 잘리지 않도록 겹치는 높이
    const full = Math.round(image.height * scale)
    for (let top = 0; top === 0 || top + overlap < full; top += step) {
      if (slices.length === MAX_SLICES) throw new Error('캡처가 너무 길어요. 나눠서 올려 주세요.')
      const height = Math.min(step + overlap, full - top)
      const canvas = Object.assign(document.createElement('canvas'), { width, height })
      const context = canvas.getContext('2d')
      context.fillStyle = '#fff'
      context.fillRect(0, 0, width, height)
      context.drawImage(image, 0, -top, width, full)
      slices.push(canvas)
    }
    image.close()
  }
  for (const quality of [0.9, 0.75, 0.6]) { // 너무 크면 화질을 조금씩 낮춥니다.
    const images = slices.map((canvas) => ({ type: 'image/jpeg', data: canvas.toDataURL('image/jpeg', quality).split(',')[1] }))
    if (images.reduce((sum, i) => sum + i.data.length, 0) <= MAX_TOTAL) return images
  }
  throw new Error('캡처가 너무 커요. 나눠서 올려 주세요.')
}

// 상품 사진을 작은 JPG로 바꿉니다. 새로 그리기 때문에 사진에 들어 있던 찍은 위치 같은 정보는 사라집니다.
const PHOTO_SIDE = 800
const PHOTO_MAX = 110_000 // 글자 수. 사진 한 장이 약 80KB를 넘지 않습니다.
export async function toPhoto(file) {
  const image = await createImageBitmap(file)
  let side = PHOTO_SIDE
  for (;;) {
    const scale = Math.min(1, side / Math.max(image.width, image.height))
    const width = Math.max(1, Math.round(image.width * scale))
    const height = Math.max(1, Math.round(image.height * scale))
    const canvas = Object.assign(document.createElement('canvas'), { width, height })
    const context = canvas.getContext('2d')
    context.fillStyle = '#fff'
    context.fillRect(0, 0, width, height)
    context.drawImage(image, 0, 0, width, height)
    for (const quality of [0.8, 0.6, 0.45]) {
      const url = canvas.toDataURL('image/jpeg', quality)
      if (url.length <= PHOTO_MAX) {
        image.close()
        return url
      }
    }
    side *= 0.75 // 그래도 크면 조금 더 줄여 봅니다.
  }
}
