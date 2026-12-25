import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ExternalLink, FileText, Pencil, Plus, Trash2, UserCheck, X } from 'lucide-react'
import {
  adminDriverDocumentPath,
  createAdminDriver,
  deleteAdminDriver,
  fetchAdminDrivers,
  openAdminDocument,
  updateAdminDriver,
} from '../../api/endpoints'
import { extractApiError } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { PageMeta } from '../../components/PageMeta'
import { PaginationControls } from '../../components/PaginationControls'
import { EmptyState, ErrorState, TableSkeleton } from '../../components/StateFeedback'
import { useToast } from '../../components/ToastContext'
import { useClientPagination } from '../../hooks/useClientPagination'
import { driverSchema, type DriverFormValues } from '../../schemas/forms'
import type { Driver } from '../../types/api'

const defaultFormValues: DriverFormValues = {
  name: '',
  phone: '',
  license_number: '',
  experience_years: 5,
  languages: 'English, Hindi, Gujarati',
  notes: '',
  is_active: true,
}

export function AdminDriversPage() {
  const queryClient = useQueryClient()
  const { notify } = useToast()

  const [editingDriver, setEditingDriver] = useState<Driver | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Driver | null>(null)
  const [licenseDocFile, setLicenseDocFile] = useState<File | null>(null)
  const [aadhaarDocFile, setAadhaarDocFile] = useState<File | null>(null)

  const driversQuery = useQuery({
    queryKey: queryKeys.adminDrivers(),
    queryFn: () => fetchAdminDrivers(),
  })

  const {
    pagedItems: pagedDrivers,
    meta: driversMeta,
    setPage,
    setPerPage,
  } = useClientPagination(driversQuery.data ?? [], 10)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DriverFormValues>({
    resolver: zodResolver(driverSchema) as never,
    defaultValues: defaultFormValues,
  })

  const invalidateDrivers = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-drivers'] })
    queryClient.invalidateQueries({ queryKey: ['admin-cars'] })
  }

  const startEdit = (driver: Driver) => {
    setEditingDriver(driver)
    setLicenseDocFile(null)
    setAadhaarDocFile(null)
    reset({
      name: driver.name,
      phone: driver.phone ?? '',
      license_number: driver.license_number ?? '',
      experience_years: driver.experience_years ?? 0,
      languages: driver.languages ?? '',
      notes: driver.notes ?? '',
      is_active: driver.is_active ?? true,
    })
  }

  const cancelEdit = () => {
    setEditingDriver(null)
    setLicenseDocFile(null)
    setAadhaarDocFile(null)
    reset(defaultFormValues)
  }

  const handleOpenDocument = async (driverId: number, type: 'license' | 'aadhaar') => {
    try {
      await openAdminDocument(adminDriverDocumentPath(driverId, type), `driver-${driverId}-${type}`)
    } catch (err) {
      notify(extractApiError(err).message, 'error')
    }
  }

  const onSubmit = async (values: DriverFormValues) => {
    const formData = new FormData()
    formData.append('name', values.name)
    formData.append('phone', values.phone)
    if (values.license_number) formData.append('license_number', values.license_number)
    formData.append('experience_years', String(values.experience_years ?? 0))
    if (values.languages) formData.append('languages', values.languages)
    if (values.notes) formData.append('notes', values.notes)
    formData.append('is_active', values.is_active ? '1' : '0')
    if (licenseDocFile) formData.append('license_document', licenseDocFile)
    if (aadhaarDocFile) formData.append('aadhaar_document', aadhaarDocFile)

    try {
      if (editingDriver) {
        await updateAdminDriver(editingDriver.id, formData)
        notify('Driver updated.', 'success')
        cancelEdit()
      } else {
        await createAdminDriver(formData)
        notify('Driver added to roster.', 'success')
        setLicenseDocFile(null)
        setAadhaarDocFile(null)
        reset(defaultFormValues)
      }
      invalidateDrivers()
    } catch (err) {
      const apiErr = extractApiError(err)
      if (apiErr.errors) {
        Object.entries(apiErr.errors).forEach(([field, msgs]) => {
          if (field in values) {
            setError(field as keyof DriverFormValues, { message: msgs[0] })
          }
        })
      }
      notify(apiErr.message, 'error')
    }
  }

  const toggleMutation = useMutation({
    mutationFn: (driver: Driver) => updateAdminDriver(driver.id, { is_active: !driver.is_active }),
    onSuccess: () => {
      invalidateDrivers()
      notify('Driver status updated.', 'success')
    },
    onError: (err) => notify(extractApiError(err).message, 'error'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteAdminDriver(id),
    onSuccess: () => {
      invalidateDrivers()
      setDeleteTarget(null)
      notify('Driver removed.', 'success')
    },
    onError: (err) => {
      setDeleteTarget(null)
      notify(extractApiError(err).message, 'error')
    },
  })

  return (
    <div className="space-y-6">
      <PageMeta title="Drivers — Admin" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-stone-900">Drivers</h1>
          <p className="mt-1 text-sm text-stone-600">
            Manage verified drivers assigned to your mandatory-driver fleet vehicles.
          </p>
        </div>
      </div>

      {/* Add / Edit Driver Form */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-stone-900">
            {editingDriver ? `Edit Driver: ${editingDriver.name}` : 'Add New Driver'}
          </h2>
          {editingDriver && (
            <button
              type="button"
              onClick={cancelEdit}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <X className="h-3.5 w-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="drv-name" className="block text-xs font-semibold text-stone-700">
              Full Name *
            </label>
            <input
              id="drv-name"
              {...register('name')}
              placeholder="e.g. Rajesh Chauhan"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="drv-phone" className="block text-xs font-semibold text-stone-700">
              Phone Number *
            </label>
            <input
              id="drv-phone"
              {...register('phone')}
              placeholder="+91 98250 11223"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>}
          </div>

          <div>
            <label htmlFor="drv-license" className="block text-xs font-semibold text-stone-700">
              License Number
            </label>
            <input
              id="drv-license"
              {...register('license_number')}
              placeholder="GJ-05-20160048219"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            {errors.license_number && (
              <p className="mt-1 text-xs text-rose-600">{errors.license_number.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="drv-exp" className="block text-xs font-semibold text-stone-700">
              Experience (Years) *
            </label>
            <input
              id="drv-exp"
              type="number"
              min={0}
              max={60}
              {...register('experience_years')}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            {errors.experience_years && (
              <p className="mt-1 text-xs text-rose-600">{errors.experience_years.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="drv-lang" className="block text-xs font-semibold text-stone-700">
              Languages Spoken
            </label>
            <input
              id="drv-lang"
              {...register('languages')}
              placeholder="English, Hindi, Gujarati"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            {errors.languages && <p className="mt-1 text-xs text-rose-600">{errors.languages.message}</p>}
          </div>

          <div className="flex items-center pt-5">
            <label className="flex items-center gap-2 text-sm font-medium text-stone-800">
              <input
                type="checkbox"
                {...register('is_active')}
                className="h-4 w-4 rounded border-stone-300"
              />
              Active for vehicle assignment
            </label>
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="drv-notes" className="block text-xs font-semibold text-stone-700">
              Admin Notes (Internal only — never shown publicly)
            </label>
            <input
              id="drv-notes"
              {...register('notes')}
              placeholder="Specialties, VIP etiquette training, route familiarity..."
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            {errors.notes && <p className="mt-1 text-xs text-rose-600">{errors.notes.message}</p>}
          </div>

          <div>
            <label htmlFor="drv-license-doc" className="block text-xs font-semibold text-stone-700">
              Driving License Document (JPG/PNG/WebP/PDF)
            </label>
            <input
              id="drv-license-doc"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => setLicenseDocFile(e.target.files?.[0] ?? null)}
              className="mt-1 block w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-700 file:mr-2.5 file:rounded file:border-0 file:bg-stone-900 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white"
            />
            {licenseDocFile ? (
              <p className="mt-1 text-[11px] font-medium text-emerald-700">Selected: {licenseDocFile.name}</p>
            ) : (
              editingDriver?.has_license_document && (
                <button
                  type="button"
                  onClick={() => void handleOpenDocument(editingDriver.id, 'license')}
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 underline"
                >
                  View current license <ExternalLink className="h-3 w-3" />
                </button>
              )
            )}
          </div>

          <div>
            <label htmlFor="drv-aadhaar-doc" className="block text-xs font-semibold text-stone-700">
              Aadhaar Card Document (JPG/PNG/WebP/PDF)
            </label>
            <input
              id="drv-aadhaar-doc"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => setAadhaarDocFile(e.target.files?.[0] ?? null)}
              className="mt-1 block w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-700 file:mr-2.5 file:rounded file:border-0 file:bg-stone-900 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white"
            />
            {aadhaarDocFile ? (
              <p className="mt-1 text-[11px] font-medium text-emerald-700">Selected: {aadhaarDocFile.name}</p>
            ) : (
              editingDriver?.has_aadhaar_document && (
                <button
                  type="button"
                  onClick={() => void handleOpenDocument(editingDriver.id, 'aadhaar')}
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 underline"
                >
                  View current Aadhaar <ExternalLink className="h-3 w-3" />
                </button>
              )
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {isSubmitting ? 'Saving...' : editingDriver ? 'Save Driver Changes' : 'Add Driver'}
          </button>
        </div>
      </form>

      {/* Drivers Table */}
      {driversQuery.isLoading ? (
        <TableSkeleton rows={5} />
      ) : driversQuery.isError ? (
        <ErrorState
          message={extractApiError(driversQuery.error).message}
          onRetry={() => driversQuery.refetch()}
        />
      ) : (driversQuery.data?.length ?? 0) === 0 ? (
        <EmptyState
          title="No drivers registered yet"
          description="Add a driver above so you can assign mandatory drivers to your fleet vehicles."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
              <tr>
                <th className="px-4 py-3">Driver</th>
                <th className="px-4 py-3">Contact &amp; License</th>
                <th className="px-4 py-3">Experience &amp; Languages</th>
                <th className="px-4 py-3">Assigned Cars</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {pagedDrivers.map((driver) => (
                <tr key={driver.id} className="hover:bg-stone-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 font-medium text-stone-900">
                      <UserCheck className="h-4 w-4 text-amber-700" />
                      <span>{driver.name}</span>
                    </div>
                    {driver.notes && (
                      <p className="mt-0.5 text-xs text-stone-500">{driver.notes}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-700">
                    <p className="font-medium text-stone-900">{driver.phone || '—'}</p>
                    <p className="text-stone-500">{driver.license_number || 'No license on file'}</p>
                    {(driver.has_license_document || driver.has_aadhaar_document) && (
                      <div className="mt-1 flex flex-wrap gap-2">
                        {driver.has_license_document && (
                          <button
                            type="button"
                            onClick={() => void handleOpenDocument(driver.id, 'license')}
                            className="inline-flex items-center gap-1 rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900 hover:bg-stone-100"
                          >
                            <FileText className="h-3 w-3" />
                            License
                          </button>
                        )}
                        {driver.has_aadhaar_document && (
                          <button
                            type="button"
                            onClick={() => void handleOpenDocument(driver.id, 'aadhaar')}
                            className="inline-flex items-center gap-1 rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900 hover:bg-stone-100"
                          >
                            <FileText className="h-3 w-3" />
                            Aadhaar
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-700">
                    <p className="font-medium text-stone-900">{driver.experience_years} yrs exp</p>
                    <p className="text-stone-500">{driver.languages || '—'}</p>
                  </td>
                  <td className="px-4 py-3 text-stone-700">{driver.cars_count ?? 0}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleMutation.mutate(driver)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        driver.is_active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-stone-100 text-stone-500'
                      }`}
                    >
                      {driver.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(driver)}
                        aria-label={`Edit ${driver.name}`}
                        className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(driver)}
                        aria-label={`Delete ${driver.name}`}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaginationControls
        meta={driversMeta}
        onPageChange={setPage}
        onPerPageChange={setPerPage}
        alwaysShow
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Driver?"
        description={`Delete driver "${deleteTarget?.name}"? Drivers currently assigned to vehicles cannot be deleted.`}
        confirmLabel="Delete"
        tone="danger"
        isSubmitting={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  )
}
