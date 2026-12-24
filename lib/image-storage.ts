import { deleteProductImage as deleteCloudinaryImage } from '@/lib/cloudinary'
import { deleteImageKitFile } from '@/lib/imagekit'
import { IMAGEKIT_STORAGE_ID_PREFIX } from '@/lib/image-storage-shared'

export async function deleteStoredImage(storageId: string) {
  if (!storageId) {
    return
  }

  if (storageId.startsWith(IMAGEKIT_STORAGE_ID_PREFIX)) {
    await deleteImageKitFile(storageId.slice(IMAGEKIT_STORAGE_ID_PREFIX.length))
    return
  }

  await deleteCloudinaryImage(storageId)
}
