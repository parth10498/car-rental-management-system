import { Link } from 'react-router-dom'
import { PageMeta } from '../../components/PageMeta'

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-24 text-center">
      <PageMeta title="Page Not Found" />
      <span className="text-sm font-semibold uppercase tracking-widest text-amber-700">404</span>
      <h1 className="mt-2 font-serif text-3xl font-bold text-stone-900">Page Not Found</h1>
      <p className="mt-2 text-sm text-stone-600">
        The page you requested does not exist or may have been moved.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
      >
        Return Home
      </Link>
    </div>
  )
}
