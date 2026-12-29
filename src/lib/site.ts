import raw from "../../content/site.json";
import { PhotoSchema } from "./schema";

export const site = {
  ...raw,
  hero: PhotoSchema.parse(raw.hero),
  request_endpoint: raw.request_endpoint as string | null,
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};
