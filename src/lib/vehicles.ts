import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import type { Prisma, Vehicle, FuelType, Transmission, BodyType, VehicleStatus } from '@prisma/client';

// ---------------------------------------------------------------------------
// Search-param boundary (AGENTS.md Section 7). Mirrors the mock schema in
// src/features/vehicles/mocks.ts so the UI swap is invisible; the frontend
// mock can be deleted when convenient.
// ---------------------------------------------------------------------------

const multi = z
  .string()
  .optional()
  .transform((v) => (v === undefined ? [] : (Array.isArray(v) ? v : [v]).filter(Boolean)));

export const vehicleListSearchSchema = z.object({
  q: z.string().optional(),
  make: z.string().optional(),
  model: z.string().optional(),
  body_type: multi,
  status: multi,
  transmission: multi,
  fuel: multi,
  colour: multi,
  min_price: z.coerce.number().int().min(0).optional(),
  max_price: z.coerce.number().int().min(0).optional(),
  year_from: z.coerce.number().int().min(1990).max(2100).optional(),
  year_to: z.coerce.number().int().min(1990).max(2100).optional(),
  sort: z
    .enum(['newest', 'price-asc', 'price-desc', 'year-desc', 'mileage-asc'])
    .catch('newest'),
  view: z.enum(['grid', 'list']).catch('grid'),
  page: z.coerce.number().int().min(1).catch(1),
});

export type VehicleListFilters = z.infer<typeof vehicleListSearchSchema>;

export function parseVehicleListSearch(
  searchParams: Record<string, string | string[] | undefined>,
): VehicleListFilters {
  const parsed = vehicleListSearchSchema.safeParse(searchParams);
  return parsed.success ? parsed.data : vehicleListSearchSchema.parse({});
}

export const VEHICLE_LIST_PAGE_SIZE = 9;

// UI status vocabulary (card + badges) — same strings the mock used.
export type VehicleStatusUi = 'in_stock' | 'new_arrival' | 'reserved' | 'sold' | 'incoming';

export type VehicleListEntry = {
  slug: string;
  make: string;
  model: string;
  trim: string;
  year: number;
  price: number;
  status: VehicleStatusUi;
  image: string;
  imageAlt: string;
  mileageKm: number;
  transmission: string;
  fuelType: string;
  engineCc: number;
  photoCount: number;
  bodyType: string;
  modelFamily: string;
  fuelCategory: string;
  colourFamily: string;
  transmissionCategory: string;
  listedAt: string;
};

export type VehicleListResult = {
  items: VehicleListEntry[];
  total: number;
  page: number;
  pageCount: number;
  rangeStart: number;
  rangeEnd: number;
};

// ---------------------------------------------------------------------------
// Mappers (DB -> UI)
// ---------------------------------------------------------------------------

export function statusToUi(status: VehicleStatus): VehicleStatusUi {
  switch (status) {
    case 'RESERVED':
      return 'reserved';
    case 'SOLD':
      return 'sold';
    case 'PENDING':
      return 'incoming';
    case 'AVAILABLE':
    default:
      return 'in_stock';
  }
}

export function fuelToDisplay(fuel: FuelType): string {
  switch (fuel) {
    case 'PETROL':
      return 'Petrol';
    case 'DIESEL':
      return 'Diesel';
    case 'HYBRID':
      return 'Hybrid';
    case 'ELECTRIC':
      return 'Electric';
    case 'LPG':
      return 'LPG';
  }
}

export function transmissionToDisplay(t: Transmission): string {
  switch (t) {
    case 'MANUAL':
      return 'Manual';
    case 'SEMI_AUTO':
      return 'Semi-Auto';
    case 'AUTOMATIC':
    default:
      return 'Automatic';
  }
}

function fuelToCategory(fuel: FuelType): string {
  switch (fuel) {
    case 'DIESEL':
      return 'diesel';
    case 'HYBRID':
      return 'hybrid';
    case 'ELECTRIC':
      return 'electric';
    case 'LPG':
    case 'PETROL':
    default:
      return 'petrol';
  }
}

function bodyTypeToCategory(body: BodyType): string {
  switch (body) {
    case 'SEDAN':
      return 'sedan';
    case 'PICKUP':
      return 'pickup';
    case 'HATCHBACK':
      return 'hatchback';
    case 'LUXURY':
      return 'luxury';
    case 'VAN':
      return 'van';
    case 'COUPE':
    case 'WAGON':
      return 'suv';
    case 'SUV':
    default:
      return 'suv';
  }
}

const BODY_TYPE_ENUM: Record<string, BodyType> = {
  suv: 'SUV',
  sedan: 'SEDAN',
  pickup: 'PICKUP',
  hatchback: 'HATCHBACK',
  luxury: 'LUXURY',
  van: 'VAN',
};

function mapVehicleToList(v: Vehicle): VehicleListEntry {
  const image = v.images[0] ?? '';
  return {
    slug: v.slug,
    make: v.make,
    model: v.model,
    trim: v.trim ?? '',
    year: v.year,
    price: v.price === null ? 0 : Number(v.price),
    status: statusToUi(v.status),
    image,
    imageAlt: `${v.year} ${v.make} ${v.model}`,
    mileageKm: v.mileage ?? 0,
    transmission: transmissionToDisplay(v.transmission),
    fuelType: fuelToDisplay(v.fuelType),
    // The current DB schema has no engine_cc / colour / drive columns
    // (open schema gap, docs/qa/backend-audit.md). Sensible neutral values
    // keep the existing card layout intact until those columns land.
    engineCc: 0,
    photoCount: v.images.length,
    bodyType: bodyTypeToCategory(v.bodyType),
    modelFamily: v.model,
    fuelCategory: fuelToCategory(v.fuelType),
    colourFamily: 'grey',
    transmissionCategory: v.transmission === 'MANUAL' ? 'manual' : 'automatic',
    listedAt: v.createdAt.toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

function emptyResult(filters: VehicleListFilters): VehicleListResult {
  return {
    items: [],
    total: 0,
    page: filters.page,
    pageCount: 1,
    rangeStart: 0,
    rangeEnd: 0,
  };
}

export async function getVehicles(
  filters: VehicleListFilters,
  options?: { featured?: boolean; limit?: number; excludeSlug?: string },
): Promise<VehicleListResult> {
  try {
    const where: Prisma.VehicleWhereInput = {};

    const searchTerms = filters.q
      ? filters.q.trim().toLowerCase().split(/\s+/).filter(Boolean)
      : [];
    if (searchTerms.length > 0) {
      where.AND = searchTerms.map((term) => ({
        OR: [
          { make: { contains: term, mode: 'insensitive' } },
          { model: { contains: term, mode: 'insensitive' } },
          { trim: { contains: term, mode: 'insensitive' } },
        ],
      }));
    }

    if (filters.make) {
      where.make = { equals: filters.make, mode: 'insensitive' };
    }
    if (filters.model) {
      where.model = { contains: filters.model, mode: 'insensitive' };
    }
    if (filters.body_type.length > 0) {
      const enums = filters.body_type
        .map((b) => BODY_TYPE_ENUM[b])
        .filter((b): b is BodyType => Boolean(b));
      if (enums.length > 0) where.bodyType = { in: enums };
    }
    if (filters.status.length > 0) {
      const statuses = filters.status
        .map((s) => {
          if (s === 'in_stock' || s === 'new_arrival') return 'AVAILABLE' as const;
          if (s === 'reserved') return 'RESERVED' as const;
          if (s === 'sold') return 'SOLD' as const;
          if (s === 'incoming') return 'PENDING' as const;
          return null;
        })
        .filter((s): s is VehicleStatus => s !== null);
      if (statuses.length > 0) where.status = { in: statuses };
    }
    if (filters.transmission.length > 0) {
      const enums: Transmission[] = [];
      if (filters.transmission.includes('automatic')) {
        enums.push('AUTOMATIC', 'SEMI_AUTO');
      }
      if (filters.transmission.includes('manual')) {
        enums.push('MANUAL');
      }
      if (enums.length > 0) where.transmission = { in: enums };
    }
    if (filters.fuel.length > 0) {
      const map: Record<string, FuelType> = {
        petrol: 'PETROL',
        diesel: 'DIESEL',
        hybrid: 'HYBRID',
        electric: 'ELECTRIC',
      };
      const enums = filters.fuel
        .map((f) => map[f])
        .filter((f): f is FuelType => Boolean(f));
      if (enums.length > 0) where.fuelType = { in: enums };
    }
    // colour: the current DB schema has no colour column — filter is a
    // no-op until the schema gap closes (docs/qa/backend-audit.md).

    if (filters.min_price !== undefined || filters.max_price !== undefined) {
      where.price = {
        ...(filters.min_price !== undefined ? { gte: filters.min_price } : {}),
        ...(filters.max_price !== undefined ? { lte: filters.max_price } : {}),
      };
    }
    if (filters.year_from !== undefined || filters.year_to !== undefined) {
      where.year = {
        ...(filters.year_from !== undefined ? { gte: filters.year_from } : {}),
        ...(filters.year_to !== undefined ? { lte: filters.year_to } : {}),
      };
    }

    const orderBy: Prisma.VehicleOrderByWithRelationInput[] = [];
    switch (filters.sort) {
      case 'price-asc':
        orderBy.push({ price: { sort: 'asc', nulls: 'last' } });
        break;
      case 'price-desc':
        orderBy.push({ price: { sort: 'desc', nulls: 'last' } });
        break;
      case 'year-desc':
        orderBy.push({ year: 'desc' });
        break;
      case 'mileage-asc':
        orderBy.push({ mileage: { sort: 'asc', nulls: 'last' } });
        break;
      case 'newest':
      default:
        orderBy.push({ createdAt: 'desc' });
    }

    if (options?.featured) {
      where.featured = true;
    }
    if (options?.excludeSlug) {
      where.slug = { not: options.excludeSlug };
    }
    const take = options?.limit ?? VEHICLE_LIST_PAGE_SIZE;
    const skip = options?.limit ? 0 : (filters.page - 1) * VEHICLE_LIST_PAGE_SIZE;
    const [rows, total] = await prisma.$transaction([
      prisma.vehicle.findMany({
        where,
        orderBy,
        skip,
        take,
      }),
      prisma.vehicle.count({ where }),
    ]);

    const items = rows.map(mapVehicleToList);
    const pageCount = Math.max(1, Math.ceil(total / take));
    const page = Math.min(filters.page, pageCount);
    return {
      items,
      total,
      page,
      pageCount,
      rangeStart: total === 0 ? 0 : skip + 1,
      rangeEnd: skip + items.length,
    };
  } catch {
    // Database unreachable or tables not migrated yet: degrade to the empty
    // state instead of crashing the page (P1001/P1002 surface here).
    return emptyResult(filters);
  }
}

export type VehicleDetailImage = { src: string; alt: string; label: string };

export type VehicleDetailData = {
  slug: string;
  title: string;
  reference: string;
  importLine: string;
  verificationBar: { label: string; items: string[] };
  gallery: {
    cover: VehicleDetailImage;
    angles: VehicleDetailImage[];
    status: VehicleStatusUi;
    statusLine: string;
    inspectedLabel: string;
  };
  price: number;
  priceNote: string;
  year: number;
  make: string;
  model: string;
  trim: string;
  mileageKm: number;
  transmission: string;
  fuelType: string;
  bodyTypeDisplay: string;
  description: string | null;
};

function mapVehicleToDetail(v: Vehicle): VehicleDetailData {
  const title = `${v.year} ${v.make} ${v.model}${v.trim ? ` ${v.trim}` : ''}`.trim();
  const status = statusToUi(v.status);
  const statusLine =
    status === 'in_stock'
      ? 'In Stock — available now'
      : status === 'reserved'
        ? 'Reserved'
        : status === 'sold'
          ? 'Sold'
          : 'Incoming — awaiting arrival';
  return {
    slug: v.slug,
    title,
    reference: `KHS-${v.slug.slice(0, 6).toUpperCase()}`,
    importLine: 'KHANS TRADING Ltd stock',
    verificationBar: {
      label: 'Verified and inspected by the KHANS TRADING Ltd team',
      items: ['Inspection report', 'Documentation support', 'Finance and trade-in help'],
    },
    gallery: {
      cover: { src: v.images[0] ?? '', alt: v.year + ' ' + v.make + ' ' + v.model, label: 'Cover photo' },
      angles: v.images.slice(1).map((src, i) => ({ src, alt: v.year + ' ' + v.make + ' ' + v.model, label: 'Photo ' + (i + 2) })),
      status,
      statusLine,
      inspectedLabel: 'Inspected',
    },
    price: v.price === null ? 0 : Number(v.price),
    priceNote: 'Price exclusive of registration',
    year: v.year,
    make: v.make,
    model: v.model,
    trim: v.trim ?? '',
    mileageKm: v.mileage ?? 0,
    transmission: transmissionToDisplay(v.transmission),
    fuelType: fuelToDisplay(v.fuelType),
    bodyTypeDisplay: bodyTypeToCategory(v.bodyType),
    description: v.description,
  };
}

export async function getVehicleBySlug(slug: string): Promise<VehicleDetailData | null> {
  try {
    const v = await prisma.vehicle.findUnique({ where: { slug } });
    return v ? mapVehicleToDetail(v) : null;
  } catch {
    return null;
  }
}

export async function getAllMakes(): Promise<string[]> {
  try {
    const rows = await prisma.vehicle.findMany({
      distinct: ['make'],
      select: { make: true },
      orderBy: { make: 'asc' },
    });
    return rows.map((r) => r.make);
  } catch {
    return [];
  }
}

export async function getAllBodyTypes(): Promise<string[]> {
  try {
    const rows = await prisma.vehicle.findMany({
      distinct: ['bodyType'],
      select: { bodyType: true },
    });
    return rows.map((r) => bodyTypeToCategory(r.bodyType));
  } catch {
    return [];
  }
}
