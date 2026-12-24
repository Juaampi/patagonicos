'use server'

import { AdoptionStatus, Prisma } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { deleteStoredImage } from '@/lib/image-storage'
import { uploadImageKitFile } from '@/lib/imagekit'
import { prisma } from '@/lib/prisma'
import type { AdoptionPet } from '@/types/store'

function mapAdoptionPet(
  pet: Prisma.AdoptionPetGetPayload<{
    include: {
      images: {
        orderBy: {
          sortOrder: 'asc'
        }
      }
    }
  }>,
): AdoptionPet {
  const animalType = pet.animalType === 'CAT' ? 'CAT' : 'DOG'

  return {
    id: pet.id,
    name: pet.name,
    animalType,
    ageLabel: pet.ageLabel,
    city: pet.city,
    province: pet.province,
    contactPhone: pet.contactPhone ?? undefined,
    status: pet.status,
    summary: pet.summary ?? undefined,
    images: pet.images.map((image) => ({
      id: image.id,
      url: image.url,
      alt: image.alt,
      sortOrder: image.sortOrder,
    })),
  }
}

export async function ensureAdoptionPetsSeeded() {
  return
}

export async function getAdoptionPets() {
  await ensureAdoptionPetsSeeded()

  try {
    const pets = await prisma.adoptionPet.findMany({
      include: {
        images: {
          orderBy: { sortOrder: 'asc' },
        },
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    })

    return pets.map(mapAdoptionPet)
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      /does not exist in the current database/i.test(error.message)
    ) {
      return []
    }

    throw error
  }
}

export async function getPublicAdoptionPets() {
  const pets = await getAdoptionPets()
  return pets.filter((pet) => pet.status === 'EN_ADOPCION')
}

export async function getAdoptionPetById(id: string) {
  await ensureAdoptionPetsSeeded()

  const pet = await prisma.adoptionPet.findUnique({
    where: { id },
    include: {
      images: {
        orderBy: { sortOrder: 'asc' },
      },
    },
  })

  return pet ? mapAdoptionPet(pet) : null
}

export async function saveAdoptionPetAction(
  _previousState: { status: 'idle' | 'success' | 'error'; message: string },
  formData: FormData,
) {
  try {
    const petId = String(formData.get('petId') ?? '').trim()
    const name = String(formData.get('name') ?? '').trim()
    const animalTypeValue = String(formData.get('animalType') ?? 'DOG').trim().toUpperCase()
    const ageLabel = String(formData.get('ageLabel') ?? '').trim()
    const city = String(formData.get('city') ?? '').trim()
    const province = String(formData.get('province') ?? '').trim()
    const summary = String(formData.get('summary') ?? '').trim()
    const contactPhone = String(formData.get('contactPhone') ?? '').trim()
    const statusValue = String(formData.get('status') ?? AdoptionStatus.EN_ADOPCION).trim()
    const deleteImageIds = formData.getAll('deleteImageIds').map((value) => String(value).trim()).filter(Boolean)
    const imageFiles = formData
      .getAll('images')
      .filter((entry): entry is File => entry instanceof File && entry.size > 0)

    if (!name || !ageLabel || !city || !province) {
      return {
        status: 'error' as const,
        message: 'Completá nombre, edad, ciudad y provincia.',
        redirectTo: undefined,
      }
    }

    const existingPet = petId
      ? await prisma.adoptionPet.findUnique({
          where: { id: petId },
          include: {
            images: {
              orderBy: { sortOrder: 'asc' },
            },
          },
        })
      : null

    if (petId && !existingPet) {
      return {
        status: 'error' as const,
        message: 'No encontramos el animal que querés editar.',
        redirectTo: undefined,
      }
    }

    if (!existingPet && imageFiles.length === 0) {
      return {
        status: 'error' as const,
        message: 'Subí al menos una imagen.',
        redirectTo: undefined,
      }
    }

    const currentImageCount = existingPet
      ? existingPet.images.filter((image) => !deleteImageIds.includes(image.id)).length
      : 0

    if (currentImageCount + imageFiles.length > 3) {
      return {
        status: 'error' as const,
        message: 'Cada animal puede tener hasta 3 imágenes.',
        redirectTo: undefined,
      }
    }

    const uploadedImages = await Promise.all(
      imageFiles.slice(0, 3).map(async (file, index) => {
        const tempPath = `data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString('base64')}`
        const uploaded = await uploadImageKitFile(tempPath, 'patagonicos/adoptions')

        return {
          url: uploaded.url,
          cloudinaryId: uploaded.storageId,
          alt: `${name} ${currentImageCount + index + 1}`,
          sortOrder: currentImageCount + index,
        }
      }),
    )

    if (existingPet && deleteImageIds.length > 0) {
      const imagesToDelete = existingPet.images.filter((image) => deleteImageIds.includes(image.id))
      await Promise.all(
        imagesToDelete.map((image) => (image.cloudinaryId ? deleteStoredImage(image.cloudinaryId) : Promise.resolve())),
      )
    }

    const status =
      statusValue === AdoptionStatus.ADOPTADO
        ? AdoptionStatus.ADOPTADO
        : statusValue === AdoptionStatus.EN_TRANSITO
          ? AdoptionStatus.EN_TRANSITO
          : AdoptionStatus.EN_ADOPCION
    const animalType = animalTypeValue === 'CAT' ? 'CAT' : 'DOG'

    if (existingPet) {
      await prisma.adoptionPet.update({
        where: { id: existingPet.id },
        data: {
          name,
          animalType,
          ageLabel,
          city,
          province,
          contactPhone: contactPhone || null,
          summary: summary || null,
          status,
          images: {
            ...(deleteImageIds.length > 0 ? { deleteMany: { id: { in: deleteImageIds } } } : {}),
            ...(uploadedImages.length > 0 ? { create: uploadedImages } : {}),
          },
        },
      })
    } else {
      await prisma.adoptionPet.create({
        data: {
          name,
          animalType,
          ageLabel,
          city,
          province,
          contactPhone: contactPhone || null,
          summary: summary || null,
          status,
          images: {
            create: uploadedImages,
          },
        },
      })
    }

    revalidatePath('/')
    revalidatePath('/adoptame')
    revalidatePath('/transito')

    return {
      status: 'success' as const,
      message: existingPet ? 'Animal actualizado correctamente.' : 'Animal agregado correctamente.',
      redirectTo: '/transito?saved=' + (existingPet ? 'updated' : 'created'),
    }
  } catch (error) {
    return {
      status: 'error' as const,
      message: error instanceof Error ? error.message : 'No se pudo guardar el animal.',
      redirectTo: undefined,
    }
  }
}

export async function deleteAdoptionPetAction(formData: FormData) {
  const petId = String(formData.get('petId') ?? '').trim()

  if (!petId) {
    return
  }

  const pet = await prisma.adoptionPet.findUnique({
    where: { id: petId },
    include: {
      images: true,
    },
  })

  if (!pet) {
    return
  }

  await Promise.all(
    pet.images.map((image) => (image.cloudinaryId ? deleteStoredImage(image.cloudinaryId) : Promise.resolve())),
  )

  await prisma.adoptionPet.delete({
    where: { id: petId },
  })

  revalidatePath('/')
  revalidatePath('/adoptame')
  revalidatePath('/transito')
}
