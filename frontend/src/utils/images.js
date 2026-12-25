/** File types the API accepts for photos (see backend/middlewares/multer.js). */
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const IMAGE_ACCEPT = ACCEPTED_IMAGE_TYPES.join(",");
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const isAllowedImageFile = (file) =>
  Boolean(file) && ACCEPTED_IMAGE_TYPES.includes(file.type);
