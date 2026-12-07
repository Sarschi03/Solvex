import { z } from "zod";

export const noArguments = z.strictObject({});
export const plantId = z.string().regex(/^[1-9]\d{0,18}$/).refine(value => /^[1-9]\d{0,18}$/.test(value) && BigInt(value) <= 9223372036854775807n, "ID presega PostgreSQL bigint.").describe("Pozitiven ID elektrarne kot niz; pridobi ga z list_my_plants.");
const text = (max: number) => z.string().trim().min(1).max(max);
const decimal = z.string().regex(/^\d{1,8}(\.\d{1,2})?$/).refine(value => Number(value) > 0, "Vrednost mora biti pozitivna.");
const date = z.string().regex(/^(?!0000)\d{4}-\d{2}-\d{2}$/).refine(value => {
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}, "Pričakovan je veljaven datum YYYY-MM-DD.");

export const getPlant = z.strictObject({ plant_id: plantId });
export const createPlant = z.strictObject({
  name: text(100).describe("Ime nove elektrarne, enolično znotraj lastnikovega računa."),
  installation_address: text(1000).describe("Naslov namestitve."),
  postal_code: z.string().trim().regex(/^\d{1,20}$/).describe("Poštna številka kot niz števk."),
  city: text(100).describe("Kraj namestitve."),
  manufacturer: text(100).optional(),
  installed_capacity_kw: decimal.optional().describe("Pozitivna moč kW kot decimalni niz, največ dve decimalki."),
  panel_count: z.number().int().min(1).max(2147483647).optional(),
  has_battery: z.boolean().optional(),
  battery_capacity_kwh: decimal.optional(),
  installed_on: date.optional(),
  installation_year: z.number().int().min(1).max(9999).optional(),
}).refine(value => !value.battery_capacity_kwh || value.has_battery === true, "Kapaciteta baterije zahteva has_battery=true.")
  .refine(value => !value.installed_on || !value.installation_year || Number(value.installed_on.slice(0, 4)) === value.installation_year, "Leto in datum namestitve se morata ujemati.");

export const inspection = z.strictObject({
  plant_id: plantId,
  description: text(4000).optional().describe("Lastnikovo sporočilo za redni pregled; brez skrivnosti."),
  preferred_date: date.refine(value => value >= new Date().toISOString().slice(0, 10), "Datum mora biti danes ali v prihodnosti (UTC).").optional(),
  requested_services: z.array(z.enum(["panel_cleaning", "battery_inspection", "electrical_inspection", "mounting_inspection"]))
    .max(4).refine(values => new Set(values).size === values.length, "Storitve se ne smejo ponavljati.").optional(),
});
