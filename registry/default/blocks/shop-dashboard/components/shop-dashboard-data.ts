// Sample data for Oakline, a made-up home goods shop. Replace this file with your own data source:
// everything on screen is worked out from `products`, `customers` and `orders`.

export const shopName = "Oakline"

export const categories = ["Furniture", "Lighting", "Tableware", "Decor", "Textiles"] as const
export type Category = (typeof categories)[number]

export interface Product {
  id: string
  name: string
  category: Category
  price: number
  stock: number
  /** Reorder when stock falls to this level. */
  reorderAt: number
  photo: string
}

/** A square crop around one point of a photo (x and y from 0 to 1, z is the zoom). */
const crop = (id: string, x: number, y: number, z: number) =>
  `https://images.unsplash.com/photo-${id}?auto=format&q=75&w=160&h=160&fit=crop&crop=focalpoint&fp-x=${x}&fp-y=${y}&fp-z=${z}`

const CUPS = "1610701596007-11502861dcfa"
const VASES = "1565193566173-7a0ee3dbe261"
const LOUNGE = "1586023492125-27b2c045efd7"
const SOFA = "1578500494198-246f612d3b3d"
const STUDIO = "1524758631624-e2822e304c36"
const LIVING = "1618221195710-dd6b41faaea6"

export const products: Product[] = [
  {
    id: "mug",
    name: "Speckled stoneware mug",
    category: "Tableware",
    price: 24,
    stock: 186,
    reorderAt: 60,
    photo: crop(CUPS, 0.22, 0.55, 1.7),
  },
  { id: "cup", name: "Cloud espresso cup", category: "Tableware", price: 16, stock: 41, reorderAt: 50, photo: crop(CUPS, 0.6, 0.65, 2.2) },
  {
    id: "vases",
    name: "Slate bottle vases, set of 3",
    category: "Decor",
    price: 78,
    stock: 64,
    reorderAt: 20,
    photo: crop(VASES, 0.6, 0.6, 1.8),
  },
  {
    id: "print",
    name: "Eclipse framed print",
    category: "Decor",
    price: 65,
    stock: 0,
    reorderAt: 15,
    photo: crop(LOUNGE, 0.55, 0.32, 2.6),
  },
  {
    id: "pampas",
    name: "Pampas in a glass vase",
    category: "Decor",
    price: 48,
    stock: 37,
    reorderAt: 15,
    photo: crop(SOFA, 0.2, 0.45, 1.5),
  },
  {
    id: "cushion",
    name: "Oat linen cushion",
    category: "Textiles",
    price: 42,
    stock: 122,
    reorderAt: 40,
    photo: crop(LIVING, 0.38, 0.65, 5),
  },
  { id: "throw", name: "Fir check throw", category: "Textiles", price: 85, stock: 18, reorderAt: 20, photo: crop(SOFA, 0.52, 0.68, 3) },
  {
    id: "desk-lamp",
    name: "Heron double lamp",
    category: "Lighting",
    price: 145,
    stock: 29,
    reorderAt: 10,
    photo: crop(STUDIO, 0.6, 0.3, 2),
  },
  {
    id: "floor-lamp",
    name: "Brass reading lamp",
    category: "Lighting",
    price: 220,
    stock: 14,
    reorderAt: 6,
    photo: crop(LOUNGE, 0.3, 0.4, 1.7),
  },
  {
    id: "pouffe",
    name: "Saddle leather pouffe",
    category: "Furniture",
    price: 160,
    stock: 23,
    reorderAt: 8,
    photo: crop(LIVING, 0.5, 0.82, 4),
  },
  {
    id: "chair",
    name: "Shell dining chair",
    category: "Furniture",
    price: 180,
    stock: 48,
    reorderAt: 16,
    photo: crop(STUDIO, 0.5, 0.75, 2.2),
  },
  {
    id: "armchair",
    name: "Marigold armchair",
    category: "Furniture",
    price: 540,
    stock: 5,
    reorderAt: 6,
    photo: crop(LOUNGE, 0.52, 0.66, 2.2),
  },
  { id: "sofa", name: "Dune leather sofa", category: "Furniture", price: 1290, stock: 4, reorderAt: 3, photo: crop(SOFA, 0.72, 0.55, 1.4) },
]

export const productById = new Map(products.map((p) => [p.id, p]))

/** Out of 100 baskets, roughly how many hold each product. */
const popularity: Record<string, number> = {
  mug: 22,
  cup: 18,
  cushion: 14,
  vases: 9,
  print: 9,
  throw: 9,
  pampas: 8,
  "desk-lamp": 6,
  pouffe: 4,
  chair: 4,
  "floor-lamp": 3,
  armchair: 2,
  sofa: 1,
}

export interface Customer {
  id: string
  name: string
  city: string
  /** Bought from the shop before the sample data starts. */
  existing: boolean
}

export type OrderStatus = "Processing" | "Shipped" | "Delivered" | "Returned"
export const statuses: OrderStatus[] = ["Processing", "Shipped", "Delivered", "Returned"]

export interface OrderLine {
  productId: string
  quantity: number
}

export interface Order {
  id: string
  /** Days since FIRST_DAY. */
  day: number
  customerId: string
  lines: OrderLine[]
  total: number
  status: OrderStatus
}

/** The sample data covers 1 September to 29 November 2026. Dates are whole days, so time zones don't matter. */
export const DAYS = 90
export const LAST = DAYS - 1
export const dateOf = (day: number) => new Date(2026, 8, 1 + day)
export const dayOf = (date: Date) =>
  Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(2026, 8, 1)) / 86_400_000)

/** A small seeded generator, so the data is the same on the server, in the browser and on every visit. */
function seeded(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const firstNames =
  "Aoife Jonas Mei Tariq Ines Wren Kofi Hannah Lena Marco Priya Tom Sofia Nils Amara Felix Yuki Clara Omar Elin Rosa Hugo Nadia Piet Zara Luca Freya Idris Marta Sven".split(
    " ",
  )
const lastNames =
  "Brennan Weber Halloran Castellan Duarte Abbott Mensah Thornby Fischer Serrano Raman Ashby Okafor Lindqvist Moreau Keller Tanaka Novak Haddad Bergman Vidal Jansen Costa Doyle Petrov Larsen Quinn Sato Maier Rossi".split(
    " ",
  )
const cities = ["Dublin", "Berlin", "Lisbon", "Utrecht", "Malmö", "Lyon", "Vienna", "Ghent", "Turin", "Cork", "Porto", "Aarhus"]

const CUSTOMERS = 900
const EXISTING = 420

// 7 shares no factor with 900, so stepping by it gives every customer a different pair of names.
export const customers: Customer[] = Array.from({ length: CUSTOMERS }, (_, i) => {
  const pair = (i * 7 + 11) % 900
  return {
    id: `C${1001 + i}`,
    name: `${firstNames[pair % 30]} ${lastNames[Math.floor(pair / 30)]}`,
    city: cities[(i * 5) % cities.length],
    existing: i < EXISTING,
  }
})

export const customerById = new Map(customers.map((c) => [c.id, c]))

function makeOrders() {
  const random = seeded(2026)
  const basket = Object.entries(popularity).flatMap(([id, weight]) => Array<string>(weight).fill(id))
  const list: Order[] = []
  for (let day = 0; day < DAYS; day++) {
    const weekday = dateOf(day).getDay()
    const busy = weekday === 0 || weekday === 6 ? 4 : weekday === 5 ? 2 : 0
    const growth = Math.floor(day / 18)
    const count = 8 + busy + growth + Math.floor(random() * 5)
    for (let n = 0; n < count; n++) {
      const lines: OrderLine[] = []
      const size = random() < 0.55 ? 1 : random() < 0.75 ? 2 : 3
      while (lines.length < size) {
        const productId = basket[Math.floor(random() * basket.length)]
        const price = productById.get(productId)!.price
        const quantity = price < 50 ? 1 + Math.floor(random() * 4) : price === 180 ? 2 : 1
        if (!lines.some((line) => line.productId === productId)) lines.push({ productId, quantity })
      }
      const age = LAST - day
      const luck = random()
      const status: OrderStatus =
        age <= 1
          ? "Processing"
          : age <= 3
            ? luck < 0.35
              ? "Processing"
              : "Shipped"
            : age <= 6
              ? luck < 0.06
                ? "Processing"
                : luck < 0.7
                  ? "Shipped"
                  : "Delivered"
              : luck < 0.045
                ? "Returned"
                : "Delivered"
      list.push({
        id: "",
        day,
        customerId: customers[Math.floor(random() * random() * CUSTOMERS)].id,
        lines,
        total: lines.reduce((sum, line) => sum + productById.get(line.productId)!.price * line.quantity, 0),
        status,
      })
    }
  }
  return list.map((order, i) => ({ ...order, id: `#${4101 + i}` }))
}

/** Oldest first. */
export const orders: Order[] = makeOrders()

/** The last `n` days of data, as dates. */
export const lastDays = (n: number) => ({ from: dateOf(LAST - n + 1), to: dateOf(LAST) })
