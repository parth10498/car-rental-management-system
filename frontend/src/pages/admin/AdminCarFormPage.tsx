import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Clock, Plus, Star, Trash2, Upload, UserCheck } from 'lucide-react'
import {
  createAdminCar,
  createAdminDriver,
  deleteCarImage,
  fetchAdminAmenities,
  fetchAdminCar,
  fetchAdminCategories,
  fetchAdminDrivers,
  fetchAdminOccasions,
  fetchAdminTimeSlots,
  updateAdminCar,
  updateCarImage,
  uploadCarImages,
} from '../../api/endpoints'
import { extractApiError } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import { PageMeta } from '../../components/PageMeta'
import { TableSkeleton } from '../../components/StateFeedback'
import { useToast } from '../../components/ToastContext'
import { adminCarSchema, type AdminCarFormValues } from '../../schemas/forms'

const MAX_CAR_IMAGES = 8
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

function formatUploadError(err: unknown): string {
  const apiErr = extractApiError(err)
  if (apiErr.errors) {
    const details = Object.values(apiErr.errors).flat().filter(Boolean)
    if (details.length > 0) return details.join(' ')
  }
  return apiErr.message || 'Image upload failed.'
}

function validateImageFiles(files: File[], existingCount: number): { valid: File[]; error: string | null } {
  const remaining = Math.max(0, MAX_CAR_IMAGES - existingCount)
  if (remaining === 0) {
    return { valid: [], error: `Maximum of ${MAX_CAR_IMAGES} photos reached. Remove an existing photo first.` }
  }

  const valid: File[] = []
  const errors: string[] = []

  for (const file of files) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      errors.push(`"${file.name}" is not a supported format (use JPEG, PNG, or WebP).`)
      continue
    }
    if (file.size > MAX_IMAGE_BYTES) {
      errors.push(`"${file.name}" exceeds the 5 MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`)
      continue
    }
    valid.push(file)
  }

  if (valid.length > remaining) {
    errors.push(`Only ${remaining} more photo${remaining === 1 ? '' : 's'} can be added (max ${MAX_CAR_IMAGES} per vehicle).`)
    return { valid: valid.slice(0, remaining), error: errors.join(' ') }
  }

  return { valid, error: errors.length > 0 ? errors.join(' ') : null }
}

export function AdminCarFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { notify } = useToast()

  const [selectedOccasionIds, setSelectedOccasionIds] = useState<number[]>([])
  const [selectedAmenityIds, setSelectedAmenityIds] = useState<number[]>([])
  const [occasionRates, setOccasionRates] = useState<Record<number, string>>({})
  const [selectedSlotIds, setSelectedSlotIds] = useState<number[]>([])
  const [slotRates, setSlotRates] = useState<Record<number, string>>({})
  const [pendingFiles, setPendingFiles] = useState<Array<{ file: File; previewUrl: string }>>([])
  const [imageError, setImageError] = useState('')
  const pendingFilesRef = useRef<Array<{ file: File; previewUrl: string }>>([])
  const slotsInitializedRef = useRef(false)
  const [showQuickDriver, setShowQuickDriver] = useState(false)
  const [quickDriverName, setQuickDriverName] = useState('')
  const [quickDriverPhone, setQuickDriverPhone] = useState('')
  const [quickDriverLicense, setQuickDriverLicense] = useState('')
  const [quickDriverExp, setQuickDriverExp] = useState('5')
  const [quickDriverLanguages, setQuickDriverLanguages] = useState('English, Hindi, Gujarati')

  const categoriesQuery = useQuery({ queryKey: queryKeys.adminCategories, queryFn: fetchAdminCategories })
  const occasionsQuery = useQuery({ queryKey: queryKeys.adminOccasions, queryFn: fetchAdminOccasions })
  const amenitiesQuery = useQuery({ queryKey: queryKeys.adminAmenities, queryFn: fetchAdminAmenities })
  const driversQuery = useQuery({ queryKey: queryKeys.adminDrivers(), queryFn: () => fetchAdminDrivers() })
  const timeSlotsQuery = useQuery({ queryKey: queryKeys.adminTimeSlots, queryFn: fetchAdminTimeSlots })

  const carQuery = useQuery({
    queryKey: queryKeys.adminCar(id || ''),
    queryFn: () => fetchAdminCar(id!),
    enabled: isEdit,
  })

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<AdminCarFormValues>({
    resolver: zodResolver(adminCarSchema) as never,
    defaultValues: {
      category_id: 0,
      name: '',
      slug: '',
      make: '',
      model: '',
      year: 2024,
      seats: 4,
      transmission: 'automatic',
      fuel_type: 'petrol',
      color: '',
      description: '',
      daily_rate: 15000,
      status: 'draft',
      is_featured: false,
      driver_required: true,
      driver_id: '',
    },
  })

  const driverRequired = watch('driver_required')

  const quickDriverMutation = useMutation({
    mutationFn: () =>
      createAdminDriver({
        name: quickDriverName.trim(),
        phone: quickDriverPhone.trim(),
        license_number: quickDriverLicense.trim() || null,
        experience_years: Number(quickDriverExp) || 0,
        languages: quickDriverLanguages.trim() || null,
        is_active: true,
      }),
    onSuccess: (driver) => {
      queryClient.invalidateQueries({ queryKey: ['admin-drivers'] })
      setValue('driver_required', true, { shouldValidate: true })
      setValue('driver_id', driver.id, { shouldValidate: true })
      setQuickDriverName('')
      setQuickDriverPhone('')
      setQuickDriverLicense('')
      setShowQuickDriver(false)
      notify(`Driver "${driver.name}" added and selected.`, 'success')
    },
    onError: (err) => notify(extractApiError(err).message, 'error'),
  })

  useEffect(() => {
    const car = carQuery.data
    if (!car) return
    reset({
      category_id: car.category_id,
      name: car.name,
      slug: car.slug,
      make: car.make,
      model: car.model,
      year: car.year ?? '',
      seats: car.seats,
      transmission: car.transmission,
      fuel_type: car.fuel_type,
      color: car.color,
      description: car.description ?? '',
      daily_rate: Number(car.daily_rate),
      status: car.status,
      is_featured: car.is_featured,
      driver_required: Boolean(car.driver_required),
      driver_id: car.driver_id ?? '',
    })
    setSelectedOccasionIds((car.occasions ?? []).map((o) => o.id))
    setSelectedAmenityIds((car.amenities ?? []).map((a) => a.id))
    const ratesMap: Record<number, string> = {}
    ;(car.rates ?? []).forEach((r) => {
      ratesMap[r.occasion_id] = r.daily_rate
    })
    setOccasionRates(ratesMap)
    setSelectedSlotIds((car.time_slots ?? []).map((s) => s.time_slot_id))
    const nextSlotRates: Record<number, string> = {}
    ;(car.time_slots ?? []).forEach((s) => {
      if (s.rate !== null && s.rate !== undefined) {
        nextSlotRates[s.time_slot_id] = s.rate
      }
    })
    setSlotRates(nextSlotRates)
    slotsInitializedRef.current = true
  }, [carQuery.data, reset])

  useEffect(() => {
    if (isEdit || slotsInitializedRef.current || !timeSlotsQuery.data?.length) return
    setSelectedSlotIds(timeSlotsQuery.data.filter((s) => s.is_active).map((s) => s.id))
    slotsInitializedRef.current = true
  }, [isEdit, timeSlotsQuery.data])

  useEffect(() => {
    pendingFilesRef.current = pendingFiles
  }, [pendingFiles])

  useEffect(() => {
    return () => {
      pendingFilesRef.current.forEach((entry) => URL.revokeObjectURL(entry.previewUrl))
    }
  }, [])

  const uploadMutation = useMutation({
    mutationFn: (files: File[]) => {
      const formData = new FormData()
      files.forEach((f) => formData.append('images[]', f))
      return uploadCarImages(id!, formData)
    },
    onSuccess: () => {
      setImageError('')
      queryClient.invalidateQueries({ queryKey: queryKeys.adminCar(id!) })
      notify('Images uploaded.', 'success')
    },
    onError: (err) => {
      const msg = formatUploadError(err)
      setImageError(msg)
      notify(msg, 'error')
    },
  })

  const handlePhotoSelection = (fileList: FileList) => {
    const existingCount = isEdit ? (carQuery.data?.images?.length ?? 0) : pendingFiles.length
    const { valid, error } = validateImageFiles(Array.from(fileList), existingCount)

    if (error) {
      setImageError(error)
      notify(error, 'error')
    } else {
      setImageError('')
    }

    if (valid.length === 0) return

    if (isEdit) {
      uploadMutation.mutate(valid)
    } else {
      setPendingFiles((prev) => [
        ...prev,
        ...valid.map((file) => ({ file, previewUrl: URL.createObjectURL(file) })),
      ])
    }
  }

  const removePendingPhoto = (index: number) => {
    setPendingFiles((prev) => {
      const target = prev[index]
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((_, idx) => idx !== index)
    })
    setImageError('')
  }

  const imageUpdateMutation = useMutation({
    mutationFn: ({ imageId, isPrimary }: { imageId: number; isPrimary: boolean }) =>
      updateCarImage(id!, imageId, { is_primary: isPrimary }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminCar(id!) })
      notify('Primary image updated.', 'success')
    },
    onError: (err) => notify(extractApiError(err).message, 'error'),
  })

  const imageDeleteMutation = useMutation({
    mutationFn: (imageId: number) => deleteCarImage(id!, imageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminCar(id!) })
      notify('Image removed.', 'success')
    },
    onError: (err) => notify(extractApiError(err).message, 'error'),
  })

  const onSubmit = async (values: AdminCarFormValues) => {
    const rates = selectedOccasionIds
      .filter((occId) => occasionRates[occId] && Number(occasionRates[occId]) >= 0)
      .map((occId) => ({ occasion_id: occId, daily_rate: occasionRates[occId] }))

    const timeSlotsPayload = selectedSlotIds.map((slotId) => ({
      time_slot_id: slotId,
      rate: slotRates[slotId] !== undefined && slotRates[slotId] !== '' ? slotRates[slotId] : null,
    }))

    const payload = {
      ...values,
      year: values.year === '' ? null : Number(values.year),
      slug: values.slug || undefined,
      driver_required: Boolean(values.driver_required),
      driver_id: values.driver_required && values.driver_id ? Number(values.driver_id) : null,
      occasion_ids: selectedOccasionIds,
      amenity_ids: selectedAmenityIds,
      rates,
      time_slots: timeSlotsPayload,
    }

    try {
      if (isEdit) {
        await updateAdminCar(id!, payload)
        queryClient.invalidateQueries({ queryKey: queryKeys.adminCar(id!) })
        queryClient.invalidateQueries({ queryKey: ['admin-cars'] })
        notify('Vehicle saved.', 'success')
      } else {
        const created = await createAdminCar(payload)
        queryClient.invalidateQueries({ queryKey: ['admin-cars'] })
        if (pendingFiles.length > 0) {
          try {
            const formData = new FormData()
            pendingFiles.forEach((entry) => formData.append('images[]', entry.file))
            await uploadCarImages(created.id, formData)
            pendingFiles.forEach((entry) => URL.revokeObjectURL(entry.previewUrl))
            setPendingFiles([])
            notify('Vehicle created and photos uploaded.', 'success')
          } catch (uploadErr) {
            const msg = formatUploadError(uploadErr)
            setImageError(msg)
            notify(`Vehicle created, but photo upload failed: ${msg}`, 'error')
          }
        } else {
          notify('Vehicle created! You can now upload photos.', 'success')
        }
        navigate(`/admin/cars/${created.id}/edit`, { replace: true })
      }
    } catch (err) {
      const apiErr = extractApiError(err)
      if (apiErr.errors) {
        Object.entries(apiErr.errors).forEach(([field, msgs]) => {
          if (field in values) {
            setError(field as keyof AdminCarFormValues, { message: msgs[0] })
          }
        })
      }
      notify(apiErr.message, 'error')
    }
  }

  if (isEdit && carQuery.isLoading) {
    return <TableSkeleton rows={6} />
  }

  const toggleId = (list: number[], setList: (v: number[]) => void, target: number) => {
    setList(list.includes(target) ? list.filter((x) => x !== target) : [...list, target])
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageMeta title={isEdit ? 'Edit Vehicle — Admin' : 'New Vehicle — Admin'} />

      <div className="flex items-center justify-between">
        <div>
          <Link to="/admin/cars" className="text-xs font-medium text-amber-800 hover:underline">
            &larr; Back to Fleet
          </Link>
          <h1 className="mt-1 font-serif text-2xl font-bold text-stone-900">
            {isEdit ? `Edit: ${carQuery.data?.name ?? ''}` : 'Add New Vehicle'}
          </h1>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="car-name" className="block text-sm font-medium text-stone-800">Display Name *</label>
            <input id="car-name" {...register('name')} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="car-category" className="block text-sm font-medium text-stone-800">Category *</label>
            <select id="car-category" {...register('category_id')} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm">
              <option value="">Select category...</option>
              {(categoriesQuery.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            {errors.category_id && <p className="mt-1 text-xs text-rose-600">{errors.category_id.message}</p>}
          </div>

          <div>
            <label htmlFor="car-slug" className="block text-sm font-medium text-stone-800">Slug (auto if blank)</label>
            <input id="car-slug" {...register('slug')} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            {errors.slug && <p className="mt-1 text-xs text-rose-600">{errors.slug.message}</p>}
          </div>

          <div>
            <label htmlFor="car-make" className="block text-sm font-medium text-stone-800">Make *</label>
            <input id="car-make" {...register('make')} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            {errors.make && <p className="mt-1 text-xs text-rose-600">{errors.make.message}</p>}
          </div>

          <div>
            <label htmlFor="car-model" className="block text-sm font-medium text-stone-800">Model *</label>
            <input id="car-model" {...register('model')} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            {errors.model && <p className="mt-1 text-xs text-rose-600">{errors.model.message}</p>}
          </div>

          <div>
            <label htmlFor="car-year" className="block text-sm font-medium text-stone-800">Year</label>
            <input id="car-year" type="number" {...register('year')} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>

          <div>
            <label htmlFor="car-seats" className="block text-sm font-medium text-stone-800">Seats *</label>
            <input id="car-seats" type="number" {...register('seats')} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            {errors.seats && <p className="mt-1 text-xs text-rose-600">{errors.seats.message}</p>}
          </div>

          <div>
            <label htmlFor="car-transmission" className="block text-sm font-medium text-stone-800">Transmission *</label>
            <select id="car-transmission" {...register('transmission')} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm">
              <option value="automatic">Automatic</option>
              <option value="manual">Manual</option>
            </select>
          </div>

          <div>
            <label htmlFor="car-fuel" className="block text-sm font-medium text-stone-800">Fuel Type *</label>
            <select id="car-fuel" {...register('fuel_type')} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm">
              <option value="petrol">Petrol</option>
              <option value="diesel">Diesel</option>
              <option value="hybrid">Hybrid</option>
              <option value="electric">Electric</option>
              <option value="cng">CNG</option>
            </select>
          </div>

          <div>
            <label htmlFor="car-color" className="block text-sm font-medium text-stone-800">Color *</label>
            <input id="car-color" {...register('color')} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            {errors.color && <p className="mt-1 text-xs text-rose-600">{errors.color.message}</p>}
          </div>

          <div>
            <label htmlFor="car-rate" className="block text-sm font-medium text-stone-800">Default Daily Rate (INR) *</label>
            <input id="car-rate" type="number" step="0.01" {...register('daily_rate')} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            {errors.daily_rate && <p className="mt-1 text-xs text-rose-600">{errors.daily_rate.message}</p>}
          </div>

          <div>
            <label htmlFor="car-status" className="block text-sm font-medium text-stone-800">Status *</label>
            <select id="car-status" {...register('status')} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm">
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              {isEdit && <option value="archived">Archived</option>}
            </select>
          </div>

          <div className="flex items-center pt-6">
            <label className="flex items-center gap-2 text-sm font-medium text-stone-800">
              <input type="checkbox" {...register('is_featured')} className="h-4 w-4 rounded border-stone-300" />
              Feature on Homepage
            </label>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="car-description" className="block text-sm font-medium text-stone-800">Description</label>
            <textarea id="car-description" rows={3} {...register('description')} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
        </div>

        {/* Driver Assignment & Mandatory Policy */}
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                <input
                  type="checkbox"
                  {...register('driver_required', {
                    onChange: (e) => {
                      if (!e.target.checked) {
                        setValue('driver_id', '', { shouldValidate: true })
                      }
                    },
                  })}
                  className="h-4 w-4 rounded border-stone-300"
                />
                <UserCheck className="h-4 w-4 text-amber-700" />
                With Driver (Mandatory for this vehicle)
              </label>
              <p className="mt-1 pl-6 text-xs text-stone-600">
                Checked by default. Public customers will see that a verified driver is mandatory and included with this vehicle.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowQuickDriver((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                <Plus className="h-3.5 w-3.5" />
                {showQuickDriver ? 'Hide Quick-Add Driver' : 'Quick-Add Driver'}
              </button>
              <Link
                to="/admin/drivers"
                className="text-xs font-medium text-amber-800 underline hover:text-amber-900"
              >
                Manage All Drivers
              </Link>
            </div>
          </div>

          {driverRequired && (
            <div>
              <label htmlFor="car-driver" className="block text-sm font-medium text-stone-800">
                Assigned Driver *
              </label>
              <select
                id="car-driver"
                {...register('driver_id')}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Select a driver...</option>
                {(driversQuery.data ?? [])
                  .filter((d) => d.is_active || String(d.id) === String(watch('driver_id') ?? ''))
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.experience_years} yrs exp{d.languages ? ` · ${d.languages}` : ''})
                      {!d.is_active ? ' [Inactive]' : ''}
                    </option>
                  ))}
              </select>
              {errors.driver_id && <p className="mt-1 text-xs text-rose-600">{errors.driver_id.message}</p>}
            </div>
          )}

          {showQuickDriver && (
            <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-700">
                Add New Driver &amp; Assign to Vehicle
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="qd-name" className="block text-xs font-medium text-stone-700">Driver Name *</label>
                  <input
                    id="qd-name"
                    type="text"
                    value={quickDriverName}
                    onChange={(e) => setQuickDriverName(e.target.value)}
                    placeholder="e.g. Rajesh Chauhan"
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="qd-phone" className="block text-xs font-medium text-stone-700">Phone *</label>
                  <input
                    id="qd-phone"
                    type="text"
                    value={quickDriverPhone}
                    onChange={(e) => setQuickDriverPhone(e.target.value)}
                    placeholder="+91 98250 11223"
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="qd-license" className="block text-xs font-medium text-stone-700">License Number</label>
                  <input
                    id="qd-license"
                    type="text"
                    value={quickDriverLicense}
                    onChange={(e) => setQuickDriverLicense(e.target.value)}
                    placeholder="GJ-05-20160048219"
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="qd-exp" className="block text-xs font-medium text-stone-700">Experience (yrs)</label>
                    <input
                      id="qd-exp"
                      type="number"
                      min={0}
                      max={60}
                      value={quickDriverExp}
                      onChange={(e) => setQuickDriverExp(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="qd-lang" className="block text-xs font-medium text-stone-700">Languages</label>
                    <input
                      id="qd-lang"
                      type="text"
                      value={quickDriverLanguages}
                      onChange={(e) => setQuickDriverLanguages(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowQuickDriver(false)}
                  className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={quickDriverMutation.isPending || quickDriverName.trim().length < 2 || quickDriverPhone.trim().length < 6}
                  onClick={() => quickDriverMutation.mutate()}
                  className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                >
                  {quickDriverMutation.isPending ? 'Saving...' : 'Save & Select Driver'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Occasions & Custom Rates */}
        <div className="border-t border-rd-border/70 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-rd-ink">
              Supported Occasions &amp; Custom Daily Rates
              <span className="ml-2 font-mono text-xs font-normal text-rd-muted tabular-nums">
                ({selectedOccasionIds.length} selected)
              </span>
            </h2>
            <div className="flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setSelectedOccasionIds((occasionsQuery.data ?? []).map((o) => o.id))}
                className="cursor-pointer font-semibold text-rd-primary hover:underline"
              >
                Select all
              </button>
              <button
                type="button"
                onClick={() => setSelectedOccasionIds([])}
                className="cursor-pointer font-medium text-rd-muted hover:text-rd-ink"
              >
                Clear all
              </button>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(occasionsQuery.data ?? []).map((occ) => {
              const checked = selectedOccasionIds.includes(occ.id)
              return (
                <div
                  key={occ.id}
                  className={`flex items-center justify-between gap-3 rounded-lg border p-3 transition ${
                    checked ? 'border-rd-primary bg-rd-primary-soft/25' : 'border-rd-border bg-rd-bg'
                  }`}
                >
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-rd-ink">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleId(selectedOccasionIds, setSelectedOccasionIds, occ.id)}
                      className="h-4 w-4 rounded-sm border-rd-border text-rd-primary"
                    />
                    {occ.name}
                  </label>
                  {checked && (
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="Override ₹"
                      value={occasionRates[occ.id] ?? ''}
                      onChange={(e) => setOccasionRates((prev) => ({ ...prev, [occ.id]: e.target.value }))}
                      className="w-28 rounded-sm border border-rd-border bg-rd-card px-2 py-1 font-mono text-xs tabular-nums"
                    />
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Dynamic Time Slots & Package Rates */}
        <div className="border-t border-stone-200 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-stone-900">
                <Clock className="h-4 w-4 text-amber-700" />
                Available Time Slots &amp; Package Rates
              </h2>
              <p className="mt-0.5 text-xs text-stone-500">
                Enable rental hour slots (e.g. 3, 6, 12, 24 hrs) for this vehicle and optionally set custom package rates.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setSelectedSlotIds((timeSlotsQuery.data ?? []).filter((s) => s.is_active).map((s) => s.id))}
                className="font-medium text-amber-800 hover:underline"
              >
                Select all active
              </button>
              <Link to="/admin/time-slots" className="font-medium text-stone-600 underline hover:text-stone-900">
                Manage Time Slots
              </Link>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(timeSlotsQuery.data ?? [])
              .filter((s) => s.is_active || selectedSlotIds.includes(s.id))
              .map((slot) => {
                const checked = selectedSlotIds.includes(slot.id)
                return (
                  <div key={slot.id} className="flex items-center justify-between gap-3 rounded-lg border border-stone-200 p-3">
                    <label className="flex items-center gap-2 text-sm font-medium text-stone-800">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleId(selectedSlotIds, setSelectedSlotIds, slot.id)}
                      />
                      <span>
                        {slot.name}
                        <span className="ml-1 text-xs text-stone-500">({slot.hours}h)</span>
                        {!slot.is_active && <span className="ml-1 text-[11px] text-rose-600">[Inactive]</span>}
                      </span>
                    </label>
                    {checked && (
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        placeholder="Auto ₹"
                        value={slotRates[slot.id] ?? ''}
                        onChange={(e) => setSlotRates((prev) => ({ ...prev, [slot.id]: e.target.value }))}
                        className="w-28 rounded border border-stone-300 px-2 py-1 text-xs"
                      />
                    )}
                  </div>
                )
              })}
          </div>
        </div>

        {/* Amenities */}
        <div className="border-t border-rd-border/70 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-rd-ink">
              Amenities
              <span className="ml-2 font-mono text-xs font-normal text-rd-muted tabular-nums">
                ({selectedAmenityIds.length} selected)
              </span>
            </h2>
            <div className="flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setSelectedAmenityIds((amenitiesQuery.data ?? []).map((a) => a.id))}
                className="cursor-pointer font-semibold text-rd-primary hover:underline"
              >
                Select all
              </button>
              <button
                type="button"
                onClick={() => setSelectedAmenityIds([])}
                className="cursor-pointer font-medium text-rd-muted hover:text-rd-ink"
              >
                Clear all
              </button>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {(amenitiesQuery.data ?? []).map((am) => {
              const checked = selectedAmenityIds.includes(am.id)
              return (
                <label
                  key={am.id}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    checked
                      ? 'border-rd-primary bg-rd-primary text-white'
                      : 'border-rd-border bg-rd-card text-rd-ink hover:border-rd-primary hover:text-rd-primary'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={checked}
                    onChange={() => toggleId(selectedAmenityIds, setSelectedAmenityIds, am.id)}
                  />
                  {am.name}
                </label>
              )
            })}
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-rd-border/70 pt-5">
          <Link to="/admin/cars" className="rounded-sm border border-rd-border px-4 py-2 text-sm font-medium text-rd-ink hover:border-rd-primary">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="cursor-pointer rounded-sm bg-rd-primary px-5 py-2 text-sm font-semibold text-white hover:bg-rd-primary-hover disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Vehicle'}
          </button>
        </div>
      </form>

      {/* Media Management (available during both create and edit) */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              Vehicle Photos{' '}
              <span className="ml-1 text-xs font-normal text-stone-500">
                ({isEdit ? (carQuery.data?.images?.length ?? 0) : pendingFiles.length} / {MAX_CAR_IMAGES})
              </span>
            </h2>
            <p className="text-xs text-stone-500">
              JPEG, PNG, or WebP up to 5 MB each (max {MAX_CAR_IMAGES} photos).
              {!isEdit && ' Selected photos upload automatically when you click Create Vehicle.'}
            </p>
          </div>
          <label
            className={`inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 ${
              uploadMutation.isPending ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
            }`}
          >
            <Upload className="h-4 w-4" />
            {uploadMutation.isPending ? 'Uploading...' : isEdit ? 'Upload Photos' : 'Select Photos'}
            <input
              type="file"
              aria-label="Upload vehicle photos"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={uploadMutation.isPending}
              className="sr-only"
              onChange={(e) => {
                if (e.target.files?.length) {
                  handlePhotoSelection(e.target.files)
                  e.target.value = ''
                }
              }}
            />
          </label>
        </div>

        {imageError && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
          >
            {imageError}
          </div>
        )}

        {isEdit ? (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            {(carQuery.data?.images ?? []).map((img) => (
              <div key={img.id} className="overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
                <img src={img.thumbnail_url || img.url} alt={img.alt_text} className="h-40 w-full object-cover" />
                <div className="flex items-center justify-between p-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => imageUpdateMutation.mutate({ imageId: img.id, isPrimary: true })}
                    className={`inline-flex items-center gap-1 rounded px-2 py-1 font-medium ${
                      img.is_primary ? 'bg-amber-100 text-amber-900' : 'text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {img.is_primary ? 'Primary' : 'Set Primary'}
                  </button>
                  <button
                    type="button"
                    onClick={() => imageDeleteMutation.mutate(img.id)}
                    aria-label="Delete image"
                    className="rounded p-1 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : pendingFiles.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            {pendingFiles.map((entry, idx) => (
              <div key={`${entry.file.name}-${idx}`} className="overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
                <img src={entry.previewUrl} alt={entry.file.name} className="h-40 w-full object-cover" />
                <div className="flex items-center justify-between gap-2 p-2.5 text-xs">
                  <span className="truncate font-medium text-stone-700">
                    {idx === 0 ? 'Primary · ' : ''}
                    {entry.file.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => removePendingPhoto(idx)}
                    aria-label={`Remove ${entry.file.name}`}
                    className="rounded p-1 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-stone-300 bg-stone-50 px-4 py-6 text-center text-xs text-stone-500">
            No photos queued yet. Select up to {MAX_CAR_IMAGES} images to upload automatically when creating this vehicle.
          </p>
        )}
      </section>
    </div>
  )
}
