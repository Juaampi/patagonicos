import { createHmac, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { env } from '@/lib/env'
import { IMAGEKIT_STORAGE_ID_PREFIX } from '@/lib/image-storage-shared'

const IMAGEKIT_UPLOAD_URL = 'https://upload.imagekit.io/api/v1/files/upload'
const IMAGEKIT_FILES_API_URL = 'https://api.imagekit.io/v1/files'

function getImageKitCredentials() {
  const publicKey = env.IMAGEKIT_PUBLIC_KEY
  const privateKey = env.IMAGEKIT_PRIVATE_KEY

  if (!publicKey || !privateKey) {
    throw new Error('Faltan configurar las credenciales de ImageKit.')
  }

  return { publicKey, privateKey }
}

function getImageKitAuthorization(privateKey: string) {
  return `Basic ${Buffer.from(`${privateKey}:`).toString('base64')}`
}

export function getImageKitUploadAuthentication() {
  const { publicKey, privateKey } = getImageKitCredentials()
  const token = randomUUID()
  const expire = Math.floor(Date.now() / 1000) + 10 * 60
  const signature = createHmac('sha1', privateKey).update(`${token}${expire}`).digest('hex')

  return { publicKey, token, expire, signature }
}

async function readImageFile(filePath: string) {
  if (!filePath.startsWith('data:')) {
    return {
      file: new Blob([Uint8Array.from(await readFile(filePath))]),
      fileName: basename(filePath),
    }
  }

  const commaIndex = filePath.indexOf(',')
  const metadata = filePath.slice(5, commaIndex)
  const encodedData = filePath.slice(commaIndex + 1)

  if (commaIndex < 0 || !metadata.endsWith(';base64')) {
    throw new Error('ImageKit recibió datos de imagen inválidos.')
  }

  const mimeType = metadata.slice(0, -';base64'.length) || 'application/octet-stream'
  const extension = mimeType.split('/')[1]?.split('+')[0] || 'bin'
  const imageData = Buffer.from(encodedData, 'base64')

  return {
    file: new Blob([Uint8Array.from(imageData)], { type: mimeType }),
    fileName: `image-${randomUUID()}.${extension}`,
  }
}

export async function uploadImageKitFile(filePath: string, folder = 'patagonicos/products') {
  const { privateKey } = getImageKitCredentials()
  const imageFile = await readImageFile(filePath)
  const formData = new FormData()
  formData.append('file', imageFile.file, imageFile.fileName)
  formData.append('fileName', imageFile.fileName)
  formData.append('folder', folder.startsWith('/') ? folder : `/${folder}`)

  const response = await fetch(IMAGEKIT_UPLOAD_URL, {
    method: 'POST',
    headers: {
      Authorization: getImageKitAuthorization(privateKey),
    },
    body: formData,
  })
  const responseBody = await response.text()

  if (!response.ok) {
    throw new Error(`Falló la subida a ImageKit (${response.status}): ${responseBody}`)
  }

  const payload = JSON.parse(responseBody) as { fileId?: unknown; url?: unknown }

  if (typeof payload.fileId !== 'string' || typeof payload.url !== 'string') {
    throw new Error('ImageKit no devolvió un identificador y una URL válidos.')
  }

  return {
    url: payload.url,
    storageId: `${IMAGEKIT_STORAGE_ID_PREFIX}${payload.fileId}`,
  }
}

export async function deleteImageKitFile(fileId: string) {
  const { privateKey } = getImageKitCredentials()
  const response = await fetch(`${IMAGEKIT_FILES_API_URL}/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: getImageKitAuthorization(privateKey),
    },
  })

  if (!response.ok) {
    const responseBody = await response.text()
    throw new Error(`Falló el borrado en ImageKit (${response.status}): ${responseBody}`)
  }
}
