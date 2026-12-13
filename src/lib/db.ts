import { Pool } from "pg";

declare global {
  var weddingPool: Pool | undefined;
}

export function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error("Falta DATABASE_URL. Configura la conexión a PostgreSQL.");
  }
  if (!global.weddingPool) {
    global.weddingPool = new Pool({ connectionString: process.env.DATABASE_URL });
  }
  return global.weddingPool;
}

export type WeddingConfig = {
  couple_names: string;
  wedding_date: string;
  ceremony_name: string;
  ceremony_address: string;
  ceremony_map_url: string;
  reception_name: string;
  reception_address: string;
  reception_map_url: string;
  music_url: string;
  welcome_text: string;
  dress_code: string;
  registry_url: string;
  lodging_url: string;
  gallery_urls: string[];
};

export type Guest = {
  id: number;
  slug: string;
  guest_name: string;
  assigned_passes: number;
  rsvp_status: "pending" | "attending" | "declined";
  confirmed_passes: number;
  guest_message: string;
  guest_names: string;
  notes: string;
  updated_at: string;
};

export const defaultConfig: WeddingConfig = {
  couple_names: "Laura & Mateo",
  wedding_date: "2027-06-19T16:00:00-06:00",
  ceremony_name: "Ceremonia",
  ceremony_address: "Hacienda Los Olivos, Valle de Bravo",
  ceremony_map_url: "https://maps.google.com/?q=Valle+de+Bravo",
  reception_name: "Recepción",
  reception_address: "Jardín Las Nubes, Valle de Bravo",
  reception_map_url: "https://maps.google.com/?q=Valle+de+Bravo",
  music_url: "",
  welcome_text: "Con mucha ilusión queremos compartir contigo el comienzo de nuestra historia juntos.",
  dress_code: "Formal · jardín",
  registry_url: "",
  lodging_url: "",
  gallery_urls: [],
};
