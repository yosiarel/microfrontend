import type { ImageLoaderProps } from 'next/image';

const CLOUDINARY_UPLOAD_SEGMENT = '/image/upload/';

/**
 * `next/image` loader backed by Cloudinary.
 *
 * The loader keeps Next's responsive `srcset` while pointing every candidate
 * straight at the Cloudinary CDN, so images are delivered in the requested
 * width, modern format (AVIF/WebP), and quality without a `/_next/image`
 * round trip through the Next.js server.
 */
export default function cloudinaryLoader({ src, width, quality }: ImageLoaderProps): string {
  const segmentIndex = src.indexOf(CLOUDINARY_UPLOAD_SEGMENT);

  if (segmentIndex === -1) {
    return src;
  }

  const transformation = `f_auto,q_${quality ?? 'auto'},w_${width}`;
  const prefix = src.slice(0, segmentIndex + CLOUDINARY_UPLOAD_SEGMENT.length);
  const publicId = src.slice(segmentIndex + CLOUDINARY_UPLOAD_SEGMENT.length);

  return `${prefix}${transformation}/${publicId}`;
}
