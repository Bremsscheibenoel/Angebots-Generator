import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import type { OfferData } from "@/lib/offer-schema";
import {
  decryptStoreValue,
  encryptStoreValue,
  isStoreEncryptionEnabled,
  type EncryptedPayload
} from "@/lib/store-crypto";

export type OfferSummary = {
  offerNumber: string;
  createdAt: string;
  validUntil: string;
  customerName: string;
  total: number;
};

type OfferStoreData = {
  offers: Record<string, OfferData>;
};

type OfferStoreFile =
  | OfferStoreData
  | {
      encrypted: EncryptedPayload;
    };

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "offers.json");

const EMPTY_STORE: OfferStoreData = {
  offers: {}
};

async function ensureStoreFile(): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });

  try {
    await readFile(STORE_PATH, "utf8");
  } catch {
    await writeFile(STORE_PATH, JSON.stringify(EMPTY_STORE, null, 2), "utf8");
  }
}

function normalizeStoreData(parsed: unknown): OfferStoreData {
  if (!parsed || typeof parsed !== "object") {
    return EMPTY_STORE;
  }

  const candidate = parsed as OfferStoreFile;

  if ("offers" in candidate && candidate.offers && typeof candidate.offers === "object") {
    return candidate as OfferStoreData;
  }

  if ("encrypted" in candidate && candidate.encrypted) {
    return decryptStoreValue<OfferStoreData>(candidate.encrypted);
  }

  return EMPTY_STORE;
}

async function readStore(): Promise<OfferStoreData> {
  await ensureStoreFile();
  const content = await readFile(STORE_PATH, "utf8");

  try {
    const parsed = JSON.parse(content) as unknown;
    return normalizeStoreData(parsed);
  } catch {
    return EMPTY_STORE;
  }
}

async function writeStore(store: OfferStoreData): Promise<void> {
  if (isStoreEncryptionEnabled()) {
    const encryptedFile: OfferStoreFile = {
      encrypted: encryptStoreValue(store)
    };
    await writeFile(STORE_PATH, JSON.stringify(encryptedFile, null, 2), "utf8");
    return;
  }

  await writeFile(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
}

export async function saveOffer(offer: OfferData): Promise<void> {
  const store = await readStore();
  store.offers[offer.offerNumber] = offer;
  await writeStore(store);
}

export async function getOffer(offerNumber: string): Promise<OfferData | null> {
  const store = await readStore();
  return store.offers[offerNumber] ?? null;
}

export async function listOffers(): Promise<OfferSummary[]> {
  const store = await readStore();

  return Object.values(store.offers)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((offer) => ({
      offerNumber: offer.offerNumber,
      createdAt: offer.createdAt,
      validUntil: offer.validUntil,
      customerName: offer.customer.name,
      total: offer.total
    }));
}
