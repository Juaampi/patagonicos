import { IMAGEKIT_STORAGE_ID_PREFIX } from '@/lib/image-storage-shared'

export type UploadedImageAsset = {
  url: string
  storageId: string
  originalName: string
}

type ImageKitUploadAuthentication = {
  publicKey: string
  token: string
  expire: number
  signature: string
}

async function getImageKitUploadAuthentication() {
  const response = await fetch('/api/admin/imagekit-auth', {
    method: 'POST',
  })
  const payload = (await response.json()) as Partial<ImageKitUploadAuthentication> & { error?: string }

  if (!response.ok) {
    throw new Error(payload.error || 'No se pudo preparar la subida de imágenes.')
  }

  if (
    typeof payload.publicKey !== 'string' ||
    typeof payload.token !== 'string' ||
    typeof payload.expire !== 'number' ||
    typeof payload.signature !== 'string'
  ) {
    throw new Error('ImageKit devolvió datos de autenticación incompletos.')
  }

  return {
    publicKey: payload.publicKey,
    token: payload.token,
    expire: payload.expire,
    signature: payload.signature,
  }
}

export async function uploadProductImageFromBrowser(file: File): Promise<UploadedImageAsset> {
  const authentication = await getImageKitUploadAuthentication()
  const body = new FormData()
  body.append('file', file)
  body.append('fileName', file.name)
  body.append('publicKey', authentication.publicKey)
  body.append('token', authentication.token)
  body.append('expire', String(authentication.expire))
  body.append('signature', authentication.signature)
  body.append('folder', '/patagonicos/products')

  const response = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
    method: 'POST',
    body,
  })
  const payload = (await response.json()) as { fileId?: unknown; url?: unknown; name?: unknown; message?: unknown }

  if (!response.ok) {
    throw new Error(
      typeof payload.message === 'string' ? payload.message : 'ImageKit rechazó la imagen.',
    )
  }

  if (typeof payload.fileId !== 'string' || typeof payload.url !== 'string') {
    throw new Error('ImageKit no devolvió una URL válida.')
  }

  return {
    url: payload.url,
    storageId: `${IMAGEKIT_STORAGE_ID_PREFIX}${payload.fileId}`,
    originalName: typeof payload.name === 'string' ? payload.name : file.name,
  }
}
