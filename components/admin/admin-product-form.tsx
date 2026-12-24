'use client'

import Link from 'next/link'
import { LoaderCircle, Plus, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useActionState, useEffect, useMemo, useState } from 'react'
import { uploadProductImageFromBrowser, type UploadedCloudinaryAsset } from '@/lib/client/cloudinary-upload'
import { saveProductAction } from '@/lib/server/catalog'
import { compareProductSizes, OUT_OF_STOCK_PLACEHOLDER_SIZE } from '@/lib/variant-utils'
import { AdminProductSubmit } from './admin-product-submit'

type CategoryOption = {
  id: string
  name: string
}

type ProductOption = {
  id: string
  name: string
  categoryName: string
}

type EditProduct = {
  id: string
  name: string
  slug: string
  animalType: 'DOG' | 'CAT' | 'HUMAN'
  mainImageUrl?: string | null
  videoUrl?: string | null
  price: number
  baseSalesCount: number
  compareAtPrice?: number | null
  shortDescription: string
  description: string
  categoryId: string
  status: 'ACTIVE' | 'INACTIVE'
  useTags: string[]
  featureTags: string[]
  materials: string[]
  careInstructions: string[]
  featured: boolean
  freeShippingUpsell: boolean
  comboArmable: boolean
  productStar: boolean
  comboProductIds: string[]
  variants: Array<{ colorName: string; colorHex: string; size: string; stock: number; sku: string }>
  sizeGuides: Array<{
    sizeLabel: string
    chestMin?: number | null
    chestMax?: number | null
    backMin?: number | null
    backMax?: number | null
    neckMin?: number | null
    neckMax?: number | null
    weightMinKg?: number | null
    weightMaxKg?: number | null
    sortOrder: number
  }>
  images: Array<{ id: string; url: string; alt: string; colorName?: string; type: 'MAIN' | 'COLOR' | 'INFO' | 'LIFESTYLE'; sortOrder: number }>
}

type VariantDraft = {
  id: string
  colorName: string
  colorHex: string
  sizeStocks: string
  sku: string
  newImageName: string
  uploadedImage: UploadedCloudinaryAsset | null
  isUploading: boolean
  uploadError: string
}

type InfoImageDraft = {
  id: string
  fileName: string
  type: 'INFO' | 'LIFESTYLE'
  sortOrder: string
  uploadedImage: UploadedCloudinaryAsset | null
  isUploading: boolean
  uploadError: string
}

type MainImageDraft = {
  fileName: string
  uploadedImage: UploadedCloudinaryAsset | null
  isUploading: boolean
  uploadError: string
}

type SizeGuideDraft = {
  id: string
  sizeLabel: string
  chestMin: string
  chestMax: string
  backMin: string
  backMax: string
  neckMin: string
  neckMax: string
  weightMinKg: string
  weightMaxKg: string
  sortOrder: string
}

const initialState = {
  status: 'idle' as 'idle' | 'success' | 'error',
  message: '',
  redirectTo: undefined as string | undefined,
}

function createVariantDraft(): VariantDraft {
  return {
    id: crypto.randomUUID(),
    colorName: '',
    colorHex: '#0B0B0B',
    sizeStocks: '',
    sku: '',
    newImageName: '',
    uploadedImage: null,
    isUploading: false,
    uploadError: '',
  }
}

function normalizeSize(value: string) {
  return value.trim().toUpperCase()
}

function parseSizeStockInput(value: string) {
  const entries = new Map<string, number>()
  const segments = value
    .split(/\r?\n|,/)
    .map((segment) => segment.trim())
    .filter(Boolean)

  for (const segment of segments) {
    let size = ''
    let stock = 0

    if (segment.includes(':')) {
      const [rawSize, rawStock] = segment.split(':')
      size = normalizeSize(rawSize)
      stock = Number(rawStock?.trim() ?? '0')
    } else {
      const stockFirst = segment.match(/^(\d+)\s+(.+)$/)
      const sizeFirst = segment.match(/^(.+?)\s+(\d+)$/)

      if (stockFirst) {
        stock = Number(stockFirst[1])
        size = normalizeSize(stockFirst[2])
      } else if (sizeFirst) {
        size = normalizeSize(sizeFirst[1])
        stock = Number(sizeFirst[2])
      }
    }

    if (!size || !Number.isFinite(stock) || stock < 0) {
      continue
    }

    entries.set(size, stock)
  }

  return Array.from(entries.entries()).map(([size, stock]) => ({ size, stock }))
}

function formatSizeStockInput(entries: Array<{ size: string; stock: number }>) {
  return entries.map((entry) => `${normalizeSize(entry.size)}:${entry.stock}`).join(', ')
}

function getSkuBaseFromVariant(sku: string, size: string) {
  const normalizedSizeSuffix =
    size === OUT_OF_STOCK_PLACEHOLDER_SIZE ? 'sin-stock' : size.toLowerCase().replace(/\s+/g, '-')

  return sku.endsWith(`-${normalizedSizeSuffix}`) ? sku.slice(0, -(normalizedSizeSuffix.length + 1)) : sku
}

function createSizeGuideDraft(sizeLabel = '', sortOrder = 0): SizeGuideDraft {
  return {
    id: crypto.randomUUID(),
    sizeLabel,
    chestMin: '',
    chestMax: '',
    backMin: '',
    backMax: '',
    neckMin: '',
    neckMax: '',
    weightMinKg: '',
    weightMaxKg: '',
    sortOrder: String(sortOrder),
  }
}

export function AdminProductForm({
  categories,
  availableProducts,
  editProduct,
  mode = 'create',
}: {
  categories: CategoryOption[]
  availableProducts: ProductOption[]
  editProduct?: EditProduct
  mode?: 'create' | 'edit'
}) {
  const router = useRouter()
  const [state, formAction, isPending] = useActionState(saveProductAction, initialState)
  const [variants, setVariants] = useState<VariantDraft[]>(
    editProduct?.variants.length
      ? Array.from(
          editProduct.variants.reduce((map, variant) => {
            const key = `${variant.colorName}__${variant.colorHex}`
            const current = map.get(key)

            if (current) {
              if (variant.size !== OUT_OF_STOCK_PLACEHOLDER_SIZE) {
                current.sizeStocks.set(variant.size, variant.stock)
              }
              if (!current.sku && variant.sku) {
                current.sku = getSkuBaseFromVariant(variant.sku, variant.size)
              }
              return map
            }

              map.set(key, {
                id: key,
                colorName: variant.colorName,
                colorHex: variant.colorHex,
                sizeStocks:
                  variant.size === OUT_OF_STOCK_PLACEHOLDER_SIZE
                    ? new Map<string, number>()
                    : new Map([[variant.size, variant.stock]]),
                sku: getSkuBaseFromVariant(variant.sku, variant.size),
              })

            return map
          }, new Map<string, { id: string; colorName: string; colorHex: string; sizeStocks: Map<string, number>; sku: string }>()),
        ).map(([, variant]) => ({
          id: variant.id,
          colorName: variant.colorName,
          colorHex: variant.colorHex,
          sizeStocks: formatSizeStockInput(
            Array.from(variant.sizeStocks.entries()).map(([size, stock]) => ({ size, stock })),
          ),
          sku: variant.sku,
          newImageName: '',
          uploadedImage: null,
          isUploading: false,
          uploadError: '',
        }))
      : [createVariantDraft()],
  )
  const [mainImage, setMainImage] = useState<MainImageDraft>({
    fileName: '',
    uploadedImage: null,
    isUploading: false,
    uploadError: '',
  })
  const [sizeGuides, setSizeGuides] = useState<SizeGuideDraft[]>(
    editProduct?.sizeGuides.length
      ? editProduct.sizeGuides.map((guide, index) => ({
          id: `${guide.sizeLabel}-${index}`,
          sizeLabel: guide.sizeLabel,
          chestMin: guide.chestMin?.toString() ?? '',
          chestMax: guide.chestMax?.toString() ?? '',
          backMin: guide.backMin?.toString() ?? '',
          backMax: guide.backMax?.toString() ?? '',
          neckMin: guide.neckMin?.toString() ?? '',
          neckMax: guide.neckMax?.toString() ?? '',
          weightMinKg: guide.weightMinKg?.toString() ?? '',
          weightMaxKg: guide.weightMaxKg?.toString() ?? '',
          sortOrder: String(guide.sortOrder ?? index),
        }))
      : [],
  )
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([])
  const [infoImages, setInfoImages] = useState<InfoImageDraft[]>([])

  const materialsValue = editProduct ? editProduct.materials.join('\n') : ''
  const careInstructionsValue = editProduct ? editProduct.careInstructions.join('\n') : ''
  const useTagsValue = editProduct ? editProduct.useTags.join(', ') : ''
  const featureTagsValue = editProduct ? editProduct.featureTags.join(', ') : ''
  const currentImagesByColor = useMemo(() => {
    const map = new Map<string, Array<{ id: string; url: string; alt: string; colorName?: string; type: 'MAIN' | 'COLOR' | 'INFO' | 'LIFESTYLE'; sortOrder: number }>>()
    for (const image of editProduct?.images ?? []) {
      if (image.type !== 'COLOR' || !image.colorName) {
        continue
      }
      if (removedImageIds.includes(image.id)) {
        continue
      }
      const current = map.get(image.colorName) ?? []
      current.push(image)
      map.set(image.colorName, current)
    }
    return map
  }, [editProduct, removedImageIds])
  const currentInfoImages = (editProduct?.images ?? []).filter(
    (image) => (image.type === 'INFO' || image.type === 'LIFESTYLE') && !removedImageIds.includes(image.id),
  )
  const variantPayload = variants
    .flatMap((variant) => {
      const colorName = variant.colorName.trim()
      const colorHex = variant.colorHex.trim() || '#0B0B0B'
      const skuBase = variant.sku.trim()
      const sizeStockEntries = parseSizeStockInput(variant.sizeStocks)

      if (!colorName && !skuBase && sizeStockEntries.length === 0) {
        return []
      }

      if (colorName && sizeStockEntries.length === 0) {
        return [[colorName, colorHex, OUT_OF_STOCK_PLACEHOLDER_SIZE, '0', skuBase ? `${skuBase}-sin-stock` : ''].join('|')]
      }

      return sizeStockEntries.map(({ size, stock }) =>
        [
          colorName,
          colorHex,
          size,
          String(stock),
          skuBase ? `${skuBase}-${size.toLowerCase().replace(/\s+/g, '-')}` : '',
        ].join('|'),
      )
    })
    .join('\n')
  const sizeGuidePayload = sizeGuides
    .map((guide) =>
      [
        normalizeSize(guide.sizeLabel),
        guide.chestMin.trim(),
        guide.chestMax.trim(),
        guide.backMin.trim(),
        guide.backMax.trim(),
        guide.neckMin.trim(),
        guide.neckMax.trim(),
        guide.weightMinKg.trim(),
        guide.weightMaxKg.trim(),
        guide.sortOrder.trim(),
      ].join('|'),
    )
    .filter((line) => line.split('|')[0])
    .join('\n')

  const updateVariant = (id: string, field: keyof VariantDraft, value: string) => {
    setVariants((current) =>
      current.map((variant) => (variant.id === id ? { ...variant, [field]: value } : variant)),
    )
  }

  const updateSizeGuide = (id: string, field: keyof SizeGuideDraft, value: string) => {
    setSizeGuides((current) => current.map((guide) => (guide.id === id ? { ...guide, [field]: value } : guide)))
  }

  const uploadMainImage = async (file: File) => {
    setMainImage({
      fileName: file.name,
      uploadedImage: null,
      isUploading: true,
      uploadError: '',
    })

    try {
      const uploadedImage = await uploadProductImageFromBrowser(file)
      setMainImage({
        fileName: file.name,
        uploadedImage,
        isUploading: false,
        uploadError: '',
      })
    } catch (error) {
      setMainImage({
        fileName: file.name,
        uploadedImage: null,
        isUploading: false,
        uploadError: error instanceof Error ? error.message : 'No se pudo subir la imagen principal.',
      })
    }
  }

  const uploadVariantImage = async (variantId: string, file: File) => {
    setVariants((current) =>
      current.map((variant) =>
        variant.id === variantId
          ? {
              ...variant,
              newImageName: file.name,
              uploadedImage: null,
              isUploading: true,
              uploadError: '',
            }
          : variant,
      ),
    )

    try {
      const uploadedImage = await uploadProductImageFromBrowser(file)
      setVariants((current) =>
        current.map((variant) =>
          variant.id === variantId
            ? {
                ...variant,
                newImageName: file.name,
                uploadedImage,
                isUploading: false,
                uploadError: '',
              }
            : variant,
        ),
      )
    } catch (error) {
      setVariants((current) =>
        current.map((variant) =>
          variant.id === variantId
            ? {
                ...variant,
                newImageName: file.name,
                uploadedImage: null,
                isUploading: false,
                uploadError: error instanceof Error ? error.message : 'No se pudo subir la imagen de la variante.',
              }
            : variant,
        ),
      )
    }
  }

  const uploadInfoImage = async (draftId: string, file: File) => {
    try {
      const uploadedImage = await uploadProductImageFromBrowser(file)
      setInfoImages((current) =>
        current.map((image) =>
          image.id === draftId
            ? {
                ...image,
                uploadedImage,
                isUploading: false,
                uploadError: '',
              }
            : image,
        ),
      )
    } catch (error) {
      setInfoImages((current) =>
        current.map((image) =>
          image.id === draftId
            ? {
                ...image,
                uploadedImage: null,
                isUploading: false,
                uploadError: error instanceof Error ? error.message : 'No se pudo subir la imagen informativa.',
              }
            : image,
        ),
      )
    }
  }

  const hasUploadingAssets =
    mainImage.isUploading ||
    variants.some((variant) => variant.isUploading) ||
    infoImages.some((image) => image.isUploading)

  useEffect(() => {
    const sizeSet = new Set<string>()
    for (const variant of variants) {
      for (const entry of parseSizeStockInput(variant.sizeStocks)) {
        sizeSet.add(normalizeSize(entry.size))
      }
    }

    const normalizedSizes = Array.from(sizeSet).sort(compareProductSizes)
    if (normalizedSizes.length === 0) {
      return
    }

    setSizeGuides((current) => {
      const existingSizes = new Set(current.map((guide) => normalizeSize(guide.sizeLabel)).filter(Boolean))
      const missingSizes = normalizedSizes.filter((size) => !existingSizes.has(size))

      if (missingSizes.length === 0) {
        return current
      }

      const startIndex = current.length
      return [...current, ...missingSizes.map((size, index) => createSizeGuideDraft(size, startIndex + index))]
    })
  }, [variants])

  useEffect(() => {
    if (state.status === 'success' && state.redirectTo) {
      router.push(state.redirectTo)
      router.refresh()
    }
  }, [router, state.redirectTo, state.status])

  return (
    <form action={formAction} className="card-surface p-7">
      <p className="eyebrow">Productos</p>
      <h2 className="mt-4 font-display text-3xl tracking-[-0.05em]">
        {mode === 'edit' ? 'Editar producto y variantes' : 'Alta clara de producto'}
      </h2>
      <p className="mt-3 text-sm leading-7 text-black/62">
        Cada variante representa un color. Ahí definís nombre, hex, stock por talle y la imagen principal de ese color.
      </p>
      {mode === 'edit' && editProduct ? (
        <div className="mt-5 rounded-[18px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Estás en modo edición. Si guardás ahora, se actualiza este producto y no se crea uno nuevo.
        </div>
      ) : null}
      {editProduct ? <input type="hidden" name="productId" value={editProduct.id} /> : null}
      <input type="hidden" name="variants" value={variantPayload} />
      <input type="hidden" name="sizeGuides" value={sizeGuidePayload} />
      <input type="hidden" name="uploadedMainImageUrl" value={mainImage.uploadedImage?.url ?? ''} />
      <input type="hidden" name="uploadedMainImagePublicId" value={mainImage.uploadedImage?.publicId ?? ''} />
      {removedImageIds.map((imageId) => (
        <input key={imageId} type="hidden" name="deleteImageIds" value={imageId} />
      ))}

      {state.message ? (
        <div
          className={`mt-5 rounded-[18px] px-4 py-3 text-sm ${
            state.status === 'error'
              ? 'border border-red-200 bg-red-50 text-red-700'
              : 'border border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {state.message}
        </div>
      ) : null}

      {hasUploadingAssets ? (
        <div className="mt-5 rounded-[18px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Esperá a que terminen de subirse las imágenes antes de guardar el producto.
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <input name="name" defaultValue={editProduct?.name} placeholder="Nombre" className="rounded-[18px] border border-black/10 bg-[#f7f7f4] px-4 py-4 text-sm outline-none" />
        <input name="slug" defaultValue={editProduct?.slug} placeholder="Slug" className="rounded-[18px] border border-black/10 bg-[#f7f7f4] px-4 py-4 text-sm outline-none" />
        <select name="animalType" defaultValue={editProduct?.animalType ?? 'DOG'} className="rounded-[18px] border border-black/10 bg-[#f7f7f4] px-4 py-4 text-sm outline-none">
          <option value="DOG">Perros</option>
          <option value="CAT">Gatos</option>
          <option value="HUMAN">Otros productos / importados</option>
        </select>
        <select name="categoryId" defaultValue={editProduct?.categoryId ?? ''} className="rounded-[18px] border border-black/10 bg-[#f7f7f4] px-4 py-4 text-sm outline-none">
          <option value="">Categoría</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        <input name="price" type="number" defaultValue={editProduct?.price} placeholder="Precio" className="rounded-[18px] border border-black/10 bg-[#f7f7f4] px-4 py-4 text-sm outline-none" />
        <input
          name="baseSalesCount"
          type="number"
          min="0"
          defaultValue={editProduct?.baseSalesCount ?? 0}
          placeholder="Vendidos base manuales"
          className="rounded-[18px] border border-black/10 bg-[#f7f7f4] px-4 py-4 text-sm outline-none"
        />
        <input name="compareAtPrice" type="number" defaultValue={editProduct?.compareAtPrice ?? ''} placeholder="Precio comparativo opcional" className="rounded-[18px] border border-black/10 bg-[#f7f7f4] px-4 py-4 text-sm outline-none" />
        <select name="status" defaultValue={editProduct?.status ?? 'ACTIVE'} className="rounded-[18px] border border-black/10 bg-[#f7f7f4] px-4 py-4 text-sm outline-none md:col-span-2">
          <option value="ACTIVE">Activo</option>
          <option value="INACTIVE">Inactivo</option>
        </select>
      </div>

      <div className="mt-4 grid gap-4">
        <input name="shortDescription" defaultValue={editProduct?.shortDescription} placeholder="Descripción corta" className="rounded-[18px] border border-black/10 bg-[#f7f7f4] px-4 py-4 text-sm outline-none" />
        <textarea name="description" defaultValue={editProduct?.description} placeholder="Descripción completa" className="min-h-32 rounded-[18px] border border-black/10 bg-[#f7f7f4] px-4 py-4 text-sm outline-none" />
      </div>

      <div className="mt-5 rounded-[24px] border border-black/10 bg-[#fafaf7] p-5">
        <p className="text-xs uppercase tracking-[0.18em] text-black/50">Imagen principal</p>
        <p className="mt-2 text-sm leading-6 text-black/58">
          Esta es la imagen global del producto. Se usa en cards, home, destacados y como primera imagen del detalle.
        </p>
        <input
          type="file"
          accept="image/*"
          className="mt-4 block w-full text-sm"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (!file) {
              setMainImage({ fileName: '', uploadedImage: null, isUploading: false, uploadError: '' })
              return
            }

            void uploadMainImage(file)
          }}
        />
        {mainImage.fileName ? (
          <div className="mt-3 rounded-[14px] border border-black/10 bg-white px-3 py-3 text-sm text-black/76">
            <div className="flex items-center gap-2">
              {mainImage.isUploading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
              <span>{mainImage.fileName}</span>
            </div>
            {mainImage.uploadError ? <p className="mt-2 text-xs text-red-600">{mainImage.uploadError}</p> : null}
            {mainImage.uploadedImage ? <p className="mt-2 text-xs text-emerald-700">Imagen subida y lista para guardar.</p> : null}
          </div>
        ) : null}
        {editProduct?.mainImageUrl ? (
          <div className="mt-3 rounded-[14px] border border-black/10 bg-white px-3 py-3 text-sm text-black/68">
            <p className="font-medium text-black/82">Imagen principal actual</p>
            <p className="mt-1 truncate text-xs text-black/46">{editProduct.mainImageUrl}</p>
          </div>
        ) : null}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <input name="useTags" defaultValue={useTagsValue} placeholder="Usos: Frío, Nieve, Lluvia" className="rounded-[18px] border border-black/10 bg-[#f7f7f4] px-4 py-4 text-sm outline-none" />
        <input name="featureTags" defaultValue={featureTagsValue} placeholder="Features: Impermeable, Térmica, Cortaviento" className="rounded-[18px] border border-black/10 bg-[#f7f7f4] px-4 py-4 text-sm outline-none" />
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <textarea
          name="materials"
          defaultValue={materialsValue}
          placeholder={'Materiales, uno por línea\nExterior impermeable\nInterior térmico'}
          className="min-h-32 rounded-[18px] border border-black/10 bg-[#f7f7f4] px-4 py-4 text-sm outline-none"
        />
        <textarea
          name="careInstructions"
          defaultValue={careInstructionsValue}
          placeholder={'Cuidados, uno por línea\nLavado suave\nSecado a la sombra'}
          className="min-h-32 rounded-[18px] border border-black/10 bg-[#f7f7f4] px-4 py-4 text-sm outline-none"
        />
      </div>

      <div className="mt-5 rounded-[24px] border border-black/10 bg-[#fafaf7] p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-black/50">Variantes completas</p>
            <p className="mt-2 text-sm leading-6 text-black/58">
              Cada tarjeta corresponde a un color. Cargá cada talle con su stock. Si querés dejar el color visible pero agotado, dejalo sin talles.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setVariants((current) => [...current, createVariantDraft()])}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-black/76 transition hover:bg-black hover:text-white"
          >
            <Plus className="h-4 w-4" />
            Agregar variante
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {variants.map((variant, index) => {
            const currentImages = currentImagesByColor.get(variant.colorName.trim()) ?? []

            return (
              <div key={variant.id} className="rounded-[24px] border border-black/10 bg-white p-5">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-black/50">Variante {index + 1}</p>
                  {variants.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => setVariants((current) => current.filter((item) => item.id !== variant.id))}
                      className="inline-flex items-center gap-2 rounded-full border border-black/10 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-black/58 transition hover:bg-black hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar variante
                    </button>
                  ) : null}
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  <div className="xl:col-span-2">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Nombre de variante</p>
                    <input
                      value={variant.colorName}
                      onChange={(event) => updateVariant(variant.id, 'colorName', event.target.value)}
                      placeholder="Ej: Negro"
                      className="mt-2 w-full rounded-[14px] border border-black/10 bg-[#f7f7f4] px-3 py-3 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Código color web</p>
                    <div className="mt-2 flex items-center gap-2 rounded-[14px] border border-black/10 bg-[#f7f7f4] px-3 py-2">
                      <span className="h-5 w-5 rounded-full border border-black/10" style={{ backgroundColor: variant.colorHex || '#0B0B0B' }} />
                      <input
                        value={variant.colorHex}
                        onChange={(event) => updateVariant(variant.id, 'colorHex', event.target.value)}
                        placeholder="#0B0B0B"
                        className="w-full bg-transparent text-sm outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid gap-3 md:grid-cols-[1.2fr_0.8fr]">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Talles y stock</p>
                    <input
                      value={variant.sizeStocks}
                      onChange={(event) => updateVariant(variant.id, 'sizeStocks', event.target.value)}
                      placeholder="XS:10, M:15, L:3"
                      className="mt-2 w-full rounded-[14px] border border-black/10 bg-[#f7f7f4] px-3 py-3 text-sm outline-none"
                    />
                    <p className="mt-2 text-xs text-black/45">
                      Podés escribir <span className="font-medium text-black/68">XS:10, M:15, L:3</span> o <span className="font-medium text-black/68">10 XS, 15 M, 3 L</span>.
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">SKU base opcional</p>
                    <input
                      value={variant.sku}
                      onChange={(event) => updateVariant(variant.id, 'sku', event.target.value)}
                      placeholder="Ej: campera-negro"
                      className="mt-2 w-full rounded-[14px] border border-black/10 bg-[#f7f7f4] px-3 py-3 text-sm outline-none"
                    />
                    <p className="mt-2 text-xs text-black/45">Si lo completás, el sistema genera uno por talle automáticamente.</p>
                  </div>
                </div>

                <div className="mt-4 rounded-[18px] border border-black/8 bg-[#f7f7f4] px-4 py-4">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Vista previa de talles publicados</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {parseSizeStockInput(variant.sizeStocks).length > 0 ? (
                      parseSizeStockInput(variant.sizeStocks).map(({ size, stock }) => (
                          <span
                            key={`${variant.id}-${size}`}
                            className="rounded-full border border-black/10 bg-white px-3 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-black/72"
                          >
                            {size}: {stock}
                          </span>
                        ))
                    ) : (
                      <span className="text-sm text-black/50">Todavía no cargaste talles con stock para este color.</span>
                    )}
                  </div>
                </div>

                <div className="mt-5 rounded-[20px] border border-dashed border-black/12 bg-[#fbfbf8] p-4">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Archivo de esta variante</p>
                  <p className="mt-2 text-sm leading-6 text-black/56">
                    Subí la imagen principal que corresponde a esta variante. Se va a usar cuando el usuario elija este color.
                  </p>

                  <input type="hidden" name="imageColorAssignments" value={variant.uploadedImage ? variant.colorName : ''} />
                  <input type="hidden" name="uploadedVariantImageUrls" value={variant.uploadedImage?.url ?? ''} />
                  <input type="hidden" name="uploadedVariantImagePublicIds" value={variant.uploadedImage?.publicId ?? ''} />
                  <input
                    type="file"
                    accept="image/*"
                    className="mt-4 block w-full text-sm"
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (!file) {
                        setVariants((current) =>
                          current.map((item) =>
                            item.id === variant.id
                              ? { ...item, newImageName: '', uploadedImage: null, isUploading: false, uploadError: '' }
                              : item,
                          ),
                        )
                        return
                      }

                      void uploadVariantImage(variant.id, file)
                    }}
                  />

                  {variant.newImageName ? (
                    <div className="mt-3 rounded-[14px] border border-black/10 bg-white px-3 py-3 text-sm text-black/76">
                      <div className="flex items-center gap-2">
                        {variant.isUploading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
                        <span>{variant.newImageName}</span>
                      </div>
                      {variant.uploadError ? <p className="mt-2 text-xs text-red-600">{variant.uploadError}</p> : null}
                      {variant.uploadedImage ? <p className="mt-2 text-xs text-emerald-700">Imagen subida y lista para guardar.</p> : null}
                    </div>
                  ) : null}

                  {currentImages.length > 0 ? (
                    <div className="mt-4">
                      <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Imágenes actuales de esta variante</p>
                      <div className="mt-3 space-y-2">
                        {currentImages.map((image, imageIndex) => (
                          <div key={`${image.id}-${imageIndex}`} className="rounded-[14px] border border-black/10 bg-white px-3 py-3 text-sm text-black/68">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="font-medium text-black/82">{image.colorName}</p>
                                <p className="mt-1 truncate text-xs text-black/46">{image.url}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setRemovedImageIds((current) =>
                                    current.includes(image.id) ? current : [...current, image.id],
                                  )
                                }
                                className="inline-flex shrink-0 items-center gap-2 rounded-full border border-black/10 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-black/58 transition hover:bg-black hover:text-white"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Eliminar imagen
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="mt-5 rounded-[24px] border border-black/10 bg-[#fafaf7] p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-black/50">Medidas por talle para buscador</p>
            <p className="mt-2 text-sm leading-6 text-black/58">
              Esta guía es aparte del stock actual. Te deja cargar pecho, lomo, cuello y peso sugerido para después recomendar talle por perro o por medidas.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSizeGuides((current) => [...current, createSizeGuideDraft('', current.length)])}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-black/76 transition hover:bg-black hover:text-white"
          >
            <Plus className="h-4 w-4" />
            Agregar guía
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {sizeGuides.length === 0 ? (
            <div className="rounded-[18px] border border-dashed border-black/12 bg-white px-4 py-4 text-sm text-black/54">
              Todavía no hay medidas cargadas. Cuando agregás talles en variantes, el sistema te sugiere filas para completarlas.
            </div>
          ) : (
            sizeGuides.map((guide, index) => (
              <div key={guide.id} className="rounded-[24px] border border-black/10 bg-white p-5">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-black/50">Talle guía {index + 1}</p>
                  <button
                    type="button"
                    onClick={() => setSizeGuides((current) => current.filter((item) => item.id !== guide.id))}
                    className="inline-flex items-center gap-2 rounded-full border border-black/10 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-black/58 transition hover:bg-black hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Eliminar
                  </button>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Talle</p>
                    <input
                      value={guide.sizeLabel}
                      onChange={(event) => updateSizeGuide(guide.id, 'sizeLabel', event.target.value)}
                      placeholder="L"
                      className="mt-2 w-full rounded-[14px] border border-black/10 bg-[#f7f7f4] px-3 py-3 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Pecho desde</p>
                    <input
                      value={guide.chestMin}
                      onChange={(event) => updateSizeGuide(guide.id, 'chestMin', event.target.value)}
                      placeholder="56"
                      className="mt-2 w-full rounded-[14px] border border-black/10 bg-[#f7f7f4] px-3 py-3 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Pecho hasta</p>
                    <input
                      value={guide.chestMax}
                      onChange={(event) => updateSizeGuide(guide.id, 'chestMax', event.target.value)}
                      placeholder="62"
                      className="mt-2 w-full rounded-[14px] border border-black/10 bg-[#f7f7f4] px-3 py-3 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Lomo desde</p>
                    <input
                      value={guide.backMin}
                      onChange={(event) => updateSizeGuide(guide.id, 'backMin', event.target.value)}
                      placeholder="38"
                      className="mt-2 w-full rounded-[14px] border border-black/10 bg-[#f7f7f4] px-3 py-3 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Lomo hasta</p>
                    <input
                      value={guide.backMax}
                      onChange={(event) => updateSizeGuide(guide.id, 'backMax', event.target.value)}
                      placeholder="42"
                      className="mt-2 w-full rounded-[14px] border border-black/10 bg-[#f7f7f4] px-3 py-3 text-sm outline-none"
                    />
                  </div>
                </div>

                <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Cuello desde</p>
                    <input
                      value={guide.neckMin}
                      onChange={(event) => updateSizeGuide(guide.id, 'neckMin', event.target.value)}
                      placeholder="34"
                      className="mt-2 w-full rounded-[14px] border border-black/10 bg-[#f7f7f4] px-3 py-3 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Cuello hasta</p>
                    <input
                      value={guide.neckMax}
                      onChange={(event) => updateSizeGuide(guide.id, 'neckMax', event.target.value)}
                      placeholder="38"
                      className="mt-2 w-full rounded-[14px] border border-black/10 bg-[#f7f7f4] px-3 py-3 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Peso desde kg</p>
                    <input
                      value={guide.weightMinKg}
                      onChange={(event) => updateSizeGuide(guide.id, 'weightMinKg', event.target.value)}
                      placeholder="18"
                      className="mt-2 w-full rounded-[14px] border border-black/10 bg-[#f7f7f4] px-3 py-3 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Peso hasta kg</p>
                    <input
                      value={guide.weightMaxKg}
                      onChange={(event) => updateSizeGuide(guide.id, 'weightMaxKg', event.target.value)}
                      placeholder="24"
                      className="mt-2 w-full rounded-[14px] border border-black/10 bg-[#f7f7f4] px-3 py-3 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Orden</p>
                    <input
                      value={guide.sortOrder}
                      onChange={(event) => updateSizeGuide(guide.id, 'sortOrder', event.target.value)}
                      placeholder={String(index)}
                      className="mt-2 w-full rounded-[14px] border border-black/10 bg-[#f7f7f4] px-3 py-3 text-sm outline-none"
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="mt-5 rounded-[24px] border border-black/10 bg-[#fafaf7] p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-black/50">Imágenes informativas</p>
            <p className="mt-2 text-sm leading-6 text-black/58">
              Cargá guía de talles, materiales, detalles o lifestyle. No dependen del color seleccionado.
              Si no subís imagen principal ni imagen de variante, la primera informativa se usa como portada inicial del producto.
            </p>
          </div>
        </div>

        <input
          type="file"
          accept="image/*"
          multiple
          className="mt-4 block w-full text-sm"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? [])
            const drafts = files.map((file, index) => ({
              id: `${crypto.randomUUID()}-${index}`,
              fileName: file.name,
              type: 'INFO' as const,
              sortOrder: String(index + 1),
              uploadedImage: null,
              isUploading: true,
              uploadError: '',
            }))
            setInfoImages(drafts)
            drafts.forEach((draft, index) => {
              const file = files[index]
              if (!file) return
              void uploadInfoImage(draft.id, file)
            })
          }}
        />

        {infoImages.length > 0 ? (
          <div className="mt-4 space-y-4">
            {infoImages.map((image) => (
              <div key={image.id} className="rounded-[20px] border border-black/10 bg-white p-4">
                <input type="hidden" name="infoImageTypes" value={image.type} />
                <input type="hidden" name="infoImageSortOrders" value={image.sortOrder} />
                <input type="hidden" name="uploadedInfoImageUrls" value={image.uploadedImage?.url ?? ''} />
                <input type="hidden" name="uploadedInfoImagePublicIds" value={image.uploadedImage?.publicId ?? ''} />
                <div className="grid gap-3 md:grid-cols-[1.1fr_0.9fr_0.6fr]">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Archivo</p>
                    <div className="mt-2 rounded-[14px] border border-black/10 bg-[#f7f7f4] px-3 py-3 text-sm text-black/76">
                      <div className="flex items-center gap-2">
                        {image.isUploading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
                        <span>{image.fileName}</span>
                      </div>
                      {image.uploadError ? <p className="mt-2 text-xs text-red-600">{image.uploadError}</p> : null}
                      {image.uploadedImage ? <p className="mt-2 text-xs text-emerald-700">Imagen subida y lista para guardar.</p> : null}
                    </div>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Tipo</p>
                    <select
                      value={image.type}
                      onChange={(event) =>
                        setInfoImages((current) =>
                          current.map((item) => (item.id === image.id ? { ...item, type: event.target.value as 'INFO' | 'LIFESTYLE' } : item)),
                        )
                      }
                      className="mt-2 w-full rounded-[14px] border border-black/10 bg-[#f7f7f4] px-3 py-3 text-sm outline-none"
                    >
                      <option value="INFO">Guía / Materiales / Detalles</option>
                      <option value="LIFESTYLE">Lifestyle</option>
                    </select>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Orden</p>
                    <input
                      value={image.sortOrder}
                      onChange={(event) =>
                        setInfoImages((current) =>
                          current.map((item) => (item.id === image.id ? { ...item, sortOrder: event.target.value } : item)),
                        )
                      }
                      className="mt-2 w-full rounded-[14px] border border-black/10 bg-[#f7f7f4] px-3 py-3 text-sm outline-none"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {currentInfoImages.length > 0 ? (
          <div className="mt-4">
            <p className="text-[11px] uppercase tracking-[0.16em] text-black/45">Imágenes informativas actuales</p>
            <div className="mt-3 space-y-2">
              {currentInfoImages.map((image) => (
                <div key={image.id} className="rounded-[14px] border border-black/10 bg-white px-3 py-3 text-sm text-black/68">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-black/82">{image.type}</p>
                      <p className="mt-1 truncate text-xs text-black/46">{image.url}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRemovedImageIds((current) => (current.includes(image.id) ? current : [...current, image.id]))}
                      className="inline-flex shrink-0 items-center gap-2 rounded-full border border-black/10 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-black/58 transition hover:bg-black hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-5 rounded-[24px] border border-black/10 bg-[#fafaf7] p-5">
        <p className="text-xs uppercase tracking-[0.18em] text-black/50">Video</p>
        <p className="mt-2 text-sm leading-6 text-black/58">
          URL opcional de Cloudinary, YouTube o archivo servido externamente.
        </p>
        <input
          name="videoUrl"
          defaultValue={editProduct?.videoUrl ?? ''}
          placeholder="https://..."
          className="mt-4 w-full rounded-[18px] border border-black/10 bg-white px-4 py-4 text-sm outline-none"
        />
      </div>

      <div className="mt-5 rounded-[24px] border border-black/10 bg-[#fafaf7] p-5">
        <p className="text-xs uppercase tracking-[0.18em] text-black/50">Prendas combinables</p>
        <p className="mt-2 text-sm leading-6 text-black/58">
          Si este producto entra al carrito, estas prendas se mostrarán como combo con 25% de descuento.
        </p>
        <div className="mt-4 grid gap-2 md:grid-cols-2">
          {availableProducts
            .filter((product) => product.id !== editProduct?.id)
            .map((product) => (
              <label key={product.id} className="flex items-start gap-3 rounded-[18px] border border-black/10 bg-white px-4 py-3 text-sm text-black/74">
                <input
                  type="checkbox"
                  name="comboProductIds"
                  value={product.id}
                  defaultChecked={editProduct?.comboProductIds.includes(product.id)}
                  className="mt-1"
                />
                <span>
                  <span className="font-medium text-black/84">{product.name}</span>
                  <span className="mt-1 block text-xs uppercase tracking-[0.12em] text-black/46">
                    {product.categoryName} · 25% off
                  </span>
                </span>
              </label>
            ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-5 text-sm text-black/68">
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" name="featured" defaultChecked={editProduct?.featured} />
          Destacado
        </label>
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" name="freeShippingUpsell" defaultChecked={editProduct?.freeShippingUpsell} />
          Producto con envío gratis
        </label>
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" name="comboArmable" defaultChecked={editProduct?.comboArmable} />
          2x1 armable
        </label>
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" name="productStar" defaultChecked={editProduct?.productStar} />
          Producto más vendido
        </label>
        {editProduct ? (
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" name="replaceImages" />
            Reemplazar imágenes actuales
          </label>
        ) : null}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <AdminProductSubmit mode={mode} pending={isPending || hasUploadingAssets} />
        <Link
          href="/admin/productos"
          className="inline-flex items-center justify-center rounded-full border border-black/10 px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-black/70 transition hover:bg-black hover:text-white"
        >
          Cancelar
        </Link>
      </div>
    </form>
  )
}
