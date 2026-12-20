
'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { CategoryFilters } from '@/components/category-filters'
import { MyApplicationsLink } from '@/components/my-applications-link'
import { PlaceDetailsDialog } from '@/components/place-details-dialog'
import { PlacesPanel } from '@/components/places-panel'
import { SearchBar } from '@/components/search-bar'
import { VkLoginButton } from '@/components/vk-login-button'

import { type Category, type Place } from '@/lib/places'
import { fetchPlaces, toFrontendPlace } from '@/lib/api/places'

const DiscountMap = dynamic(() => import('@/components/discount-map'), {
  ssr: false,
  loading: () => (
    <div
      className="h-full w-full animate-pulse bg-muted"
      aria-hidden="true"
    />
  ),
})

export function DiscountsApp() {
  const [query, setQuery] = useState('')
  const [activeCategories, setActiveCategories] = useState<Category[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [panelOpen, setPanelOpen] = useState(true)
  const [detailsId, setDetailsId] = useState<string | null>(null)
  const [focusNonce, setFocusNonce] = useState(0)

  // Состояния загрузки данных с backend
  const [places, setPlaces] = useState<Place[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  // Загрузка заведений с Go API
  useEffect(() => {
    let cancelled = false

    async function loadPlaces() {
      setIsLoading(true)
      setLoadError(null)

      try {
        const apiPlaces = await fetchPlaces()

        if (cancelled) return

        const frontendPlaces = apiPlaces.map(toFrontendPlace)

        setPlaces(frontendPlaces)
      } catch (error) {
        if (cancelled) return

        setLoadError(
          error instanceof Error
            ? error.message
            : 'Не удалось загрузить заведения',
        )
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    void loadPlaces()

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  // Поиск и фильтрация заведений
  const filteredPlaces = useMemo(() => {
    const normalized = query.trim().toLowerCase()

    return places.filter((place) => {
      const matchesCategory =
        activeCategories.length === 0 ||
        activeCategories.includes(place.category)

      const matchesQuery =
        !normalized ||
        place.name.toLowerCase().includes(normalized) ||
        place.address.toLowerCase().includes(normalized)

      return matchesCategory && matchesQuery
    })
  }, [places, query, activeCategories])

  const toggleCategory = (category: Category) => {
    setActiveCategories((current) =>
      current.includes(category)
        ? current.filter((c) => c !== category)
        : [...current, category],
    )
  }

  const handleSelect = (id: string) => {
    setSelectedId(id)
    setDetailsId(id)
  }

  const handleShowOnMap = (id: string) => {
    setDetailsId(null)
    setSelectedId(id)
    setFocusNonce((n) => n + 1)

    if (window.matchMedia('(max-width: 767px)').matches) {
      setPanelOpen(false)
    }
  }

  // Получение выбранного заведения из данных backend
  const detailsPlace =
    places.find((place) => place.id === detailsId) ?? null

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-muted">
      <h1 className="sr-only">
        СтудСкидки — карта студенческих скидок
      </h1>

      {/* Индикатор загрузки */}
      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          className="absolute inset-0 z-40 flex items-center justify-center bg-white/70 backdrop-blur-sm"
        >
          <div className="rounded-2xl bg-white px-6 py-4 shadow-xl">
            Загружаем заведения...
          </div>
        </div>
      )}

      {/* Сообщение об ошибке и повторная загрузка */}
      {loadError && !isLoading && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-white/80 p-4">
          <div
            role="alert"
            className="max-w-md rounded-2xl bg-white p-6 text-center shadow-xl"
          >
            <h2 className="text-lg font-bold">
              Не удалось загрузить заведения
            </h2>

            <p className="mt-2 text-sm text-muted-foreground">
              {loadError}
            </p>

            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="mt-4 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
            >
              Повторить
            </button>
          </div>
        </div>
      )}

      {/* Карта */}
      <div className="absolute inset-0 isolate z-0">
        <DiscountMap
          places={filteredPlaces}
          selectedId={selectedId}
          focusNonce={focusNonce}
          onSelect={handleSelect}
        />
      </div>

      {/* Верхняя панель */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-col gap-3 p-4">
        <div className="flex items-start gap-3 md:justify-center">
          <div className="pointer-events-auto flex min-w-0 flex-1 flex-col gap-3 md:max-w-xl">
            <SearchBar
              value={query}
              onChange={setQuery}
            />

            <CategoryFilters
              active={activeCategories}
              onToggle={toggleCategory}
            />
          </div>

          <div className="pointer-events-auto flex shrink-0 items-center gap-2 md:absolute md:right-4 md:top-4">
            <Link
              href="/add"
              className="flex h-12 items-center gap-2 rounded-full border border-white/60 bg-white/85 px-3.5 text-sm font-semibold text-foreground shadow-lg shadow-foreground/5 backdrop-blur-xl transition hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 lg:px-5"
            >
              <Plus className="size-5 text-primary" aria-hidden="true" />
              <span className="sr-only lg:not-sr-only">
                Добавить место
              </span>
            </Link>

            <MyApplicationsLink />
            <VkLoginButton />
          </div>
        </div>
      </header>

      {/* Список заведений */}
      <PlacesPanel
        places={filteredPlaces}
        open={panelOpen}
        onOpenChange={setPanelOpen}
        selectedId={selectedId}
        onSelect={handleSelect}
      />

      {/* Карточка выбранного заведения */}
      <PlaceDetailsDialog
        place={detailsPlace}
        onClose={() => setDetailsId(null)}
        onShowOnMap={handleShowOnMap}
      />
    </main>
  )
}
