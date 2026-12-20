import type { Place } from '@/lib/places'

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8080'

// Категории, которые возвращает Go backend.
export type ApiCategory =
  | 'food'
  | 'coffee'
  | 'entertainment'
  | 'clothing'
  | 'education'
  | 'sports'
  | 'other'

// Формат одного заведения из API.
export type ApiPlace = {
  id: string
  name: string
  category: ApiCategory
  address: string
  location: {
    lat: number
    lng: number
  }
  discounts_count: number
  last_verified_at: string | null
}

// Получение списка заведений с backend.
export async function fetchPlaces(): Promise<ApiPlace[]> {
  const baseUrl = API_BASE_URL.replace(/\/+$/, '')

  const response = await fetch(`${baseUrl}/api/v1/places`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    cache: 'no-store',
  })

  if (!response.ok) {
    throw new Error(
      `Ошибка загрузки заведений: HTTP ${response.status}`,
    )
  }

  const data: unknown = await response.json()

  if (!Array.isArray(data)) {
    throw new Error('Backend вернул некорректный список заведений')
  }

  return data as ApiPlace[]
}

function formatDiscountCount(count: number): string {
  const lastTwo = count % 100
  const lastDigit = count % 10

  let word = 'скидок'

  if (lastTwo < 11 || lastTwo > 14) {
    if (lastDigit === 1) word = 'скидка'
    else if (lastDigit >= 2 && lastDigit <= 4) word = 'скидки'
  }

  return `${count} ${word}`
}

export function toFrontendPlace(place: ApiPlace): Place {
  const discountLabel = formatDiscountCount(place.discounts_count)

  return {
    id: place.id,
    name: place.name,
    address: place.address,
    category: place.category,
    coords: [place.location.lat, place.location.lng],

    discount: discountLabel,
    note: `В каталоге указано: ${discountLabel}. Подробные условия пока не передаются API.`,

    conditions: [],
    image: '/placeholder.svg',
  }
}

