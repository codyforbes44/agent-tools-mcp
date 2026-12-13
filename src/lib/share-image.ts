import preview from "@/assets/wardcove-link-preview.png.asset.json";
import { SITE_URL } from "./brand";

const url = `${SITE_URL}${preview.url}`;
const alt = "Wardcove: one private home for every AI agent you run. An example list of agents, each with its own file access.";

/** Link-preview image tags for public pages. Spread into a leaf route's head().meta; never into __root.tsx. */
export const SHARE_IMAGE_META = [
  { property: "og:image", content: url },
  { property: "og:image:type", content: "image/png" },
  { property: "og:image:width", content: "1200" },
  { property: "og:image:height", content: "630" },
  { property: "og:image:alt", content: alt },
  { name: "twitter:image", content: url },
  { name: "twitter:image:alt", content: alt },
];
