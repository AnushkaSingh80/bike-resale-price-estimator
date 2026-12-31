import type { CatalogEntry, CatalogMakeGroup } from "./types";

export const ASSUMPTION_NOTE =
  "Base prices are approximate assumed ex-showroom values in INR for demonstration only, not live market data.";

/**
 * Editable catalog of popular Indian two-wheelers.
 * All prices are approximate assumptions (INR) for the estimator demo.
 */
export const BIKE_CATALOG: CatalogEntry[] = [
  // Hero
  { make: "Hero", model: "Splendor Plus", variant: "Drum", basePrice: 77000, engineCc: 97 },
  { make: "Hero", model: "Splendor Plus", variant: "i3S Alloy", basePrice: 80000, engineCc: 97 },
  { make: "Hero", model: "Splendor Plus", variant: "XTEC", basePrice: 83000, engineCc: 97 },

  // Honda
  { make: "Honda", model: "Activa 6G", variant: "Standard", basePrice: 79000, engineCc: 110 },
  { make: "Honda", model: "Activa 6G", variant: "Deluxe", basePrice: 82000, engineCc: 110 },
  { make: "Honda", model: "Activa 6G", variant: "H-Smart", basePrice: 85000, engineCc: 110 },
  { make: "Honda", model: "Shine 125", variant: "Drum", basePrice: 82000, engineCc: 124 },
  { make: "Honda", model: "Shine 125", variant: "Disc", basePrice: 86000, engineCc: 124 },

  // Bajaj
  { make: "Bajaj", model: "Pulsar 150", variant: "Single Disc", basePrice: 115000, engineCc: 149 },
  { make: "Bajaj", model: "Pulsar 150", variant: "Twin Disc", basePrice: 120000, engineCc: 149 },

  // TVS
  { make: "TVS", model: "Apache RTR 160 4V", variant: "Drum", basePrice: 125000, engineCc: 160 },
  { make: "TVS", model: "Apache RTR 160 4V", variant: "Disc", basePrice: 130000, engineCc: 160 },
  { make: "TVS", model: "Apache RTR 160 4V", variant: "Special Edition", basePrice: 135000, engineCc: 160 },

  // Royal Enfield
  { make: "Royal Enfield", model: "Classic 350", variant: "Redditch", basePrice: 195000, engineCc: 349 },
  { make: "Royal Enfield", model: "Classic 350", variant: "Halcyon", basePrice: 205000, engineCc: 349 },
  { make: "Royal Enfield", model: "Classic 350", variant: "Dark", basePrice: 225000, engineCc: 349 },

  // Yamaha
  { make: "Yamaha", model: "MT-15 V2", variant: "Standard", basePrice: 170000, engineCc: 155 },
  { make: "Yamaha", model: "MT-15 V2", variant: "Deluxe", basePrice: 175000, engineCc: 155 },

  // KTM
  { make: "KTM", model: "Duke 200", variant: "Standard", basePrice: 205000, engineCc: 200 },
];

export function findBikeVariant(
  make: string,
  model: string,
  variant: string,
): CatalogEntry | undefined {
  const m = make.trim().toLowerCase();
  const mod = model.trim().toLowerCase();
  const v = variant.trim().toLowerCase();
  return BIKE_CATALOG.find(
    (entry) =>
      entry.make.toLowerCase() === m &&
      entry.model.toLowerCase() === mod &&
      entry.variant.toLowerCase() === v,
  );
}

export function getGroupedCatalog(): CatalogMakeGroup[] {
  const makeMap = new Map<string, Map<string, CatalogEntry[]>>();

  for (const entry of BIKE_CATALOG) {
    let modelMap = makeMap.get(entry.make);
    if (!modelMap) {
      modelMap = new Map();
      makeMap.set(entry.make, modelMap);
    }
    const list = modelMap.get(entry.model) ?? [];
    list.push(entry);
    modelMap.set(entry.model, list);
  }

  return Array.from(makeMap.entries()).map(([make, modelMap]) => ({
    make,
    models: Array.from(modelMap.entries()).map(([model, variants]) => ({
      model,
      variants: variants.map(({ variant, basePrice, engineCc }) => ({
        variant,
        basePrice,
        engineCc,
      })),
    })),
  }));
}
