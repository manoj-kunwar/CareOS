import { useEffect } from "react";

const SITE_NAME = "CareOS";
const DEFAULT_TITLE = "CareOS — Book online doctor appointments and video consultations";
const DEFAULT_DESCRIPTION =
  "Book appointments with verified specialists, consult by video call, and keep track of your care in one simple, secure place.";
const SITE_URL = (
  import.meta.env.VITE_SITE_URL || "https://doctor-and-patient.vercel.app"
).replace(/\/$/, "");

/** Create the tag once and reuse it, so navigations never duplicate metadata. */
const upsertMeta = (attribute, key, content) => {
  let tag = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
};

const upsertLink = (rel, href) => {
  let tag = document.head.querySelector(`link[rel="${rel}"]`);
  if (!tag) {
    tag = document.createElement("link");
    tag.setAttribute("rel", rel);
    document.head.appendChild(tag);
  }
  tag.setAttribute("href", href);
};

/**
 * Set per-route title, description, canonical URL and Open Graph / Twitter
 * tags. `path` is the route path ("/doctors"); it is appended to the site URL.
 */
export const usePageMeta = ({ title, description, path = "", noindex = false } = {}) => {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE;
    const summary = description || DEFAULT_DESCRIPTION;
    const canonical = `${SITE_URL}${path}`;

    document.title = fullTitle;
    upsertMeta("name", "description", summary);
    upsertMeta("name", "robots", noindex ? "noindex, nofollow" : "index, follow");

    upsertMeta("property", "og:title", fullTitle);
    upsertMeta("property", "og:description", summary);
    upsertMeta("property", "og:url", canonical);
    upsertMeta("property", "og:type", "website");
    upsertMeta("property", "og:site_name", SITE_NAME);

    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", fullTitle);
    upsertMeta("name", "twitter:description", summary);

    upsertLink("canonical", canonical);
  }, [title, description, path, noindex]);
};

export { SITE_URL, SITE_NAME };
