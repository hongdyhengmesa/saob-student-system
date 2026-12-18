/**
 * Student photos are resized in the browser before they are sent to the API.
 * This keeps the stored data URL small (a square JPEG of a few tens of KB)
 * while avoiding a separate upload endpoint or file server.
 */

export const PHOTO_ERRORS = {
  TYPE: 'photoType',
  SIZE: 'photoSize',
  DECODE: 'photoDecode',
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_SOURCE_BYTES = 10 * 1024 * 1024
const OUTPUT_SIZE = 360
// The API accepts up to 1,500,000 characters; stay comfortably below it.
const MAX_DATA_URL_LENGTH = 1_200_000

const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error(PHOTO_ERRORS.DECODE))
    reader.readAsDataURL(file)
  })

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(PHOTO_ERRORS.DECODE))
    image.src = src
  })

/**
 * @param {File} file image selected by the enrollment form
 * @returns {Promise<string>} square JPEG data URL ready for the API
 */
export async function compressStudentPhoto(file) {
  if (!file) return null

  if (!ACCEPTED_TYPES.includes(file.type)) {
    throw new Error(PHOTO_ERRORS.TYPE)
  }

  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error(PHOTO_ERRORS.SIZE)
  }

  const source = await readAsDataUrl(file)
  const image = await loadImage(source)

  const width = image.naturalWidth || image.width
  const height = image.naturalHeight || image.height
  const side = Math.min(width, height)

  if (!side) {
    throw new Error(PHOTO_ERRORS.DECODE)
  }

  const canvas = document.createElement('canvas')
  canvas.width = OUTPUT_SIZE
  canvas.height = OUTPUT_SIZE

  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error(PHOTO_ERRORS.DECODE)
  }

  // Transparent PNG/WebP pixels become white instead of black.
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE)
  context.drawImage(
    image,
    Math.floor((width - side) / 2),
    Math.floor((height - side) / 2),
    side,
    side,
    0,
    0,
    OUTPUT_SIZE,
    OUTPUT_SIZE,
  )

  for (const quality of [0.82, 0.7, 0.58, 0.45]) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality)
    if (dataUrl.length <= MAX_DATA_URL_LENGTH) return dataUrl
  }

  throw new Error(PHOTO_ERRORS.SIZE)
}
