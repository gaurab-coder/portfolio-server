// utils/processImages.js
const { uploadToCloudinary } = require('./cloudinary');

/**
 * Processes embedded images:
 * - Extracts Base64 images from HTML
 * - Uploads them (and any separately uploaded files) to Cloudinary
 * - Replaces them with <img data-public-id="..." src="/api/image/...">
 *   → Stores public_id reliably, but provides fallback src for emails/SSR
 */
const processEmbeddedImages = async (content, embeddedFiles = []) => {
  if (!content || typeof content !== 'string') return content;

  // Temporary placeholders for tracking images during processing
  const base64Imgs = [];

  // Step 1: Replace all Base64 images with temporary placeholders
  content = content.replace(
    /<img[^>]+src="data:image\/[^;]+;base64,([^"]+)"[^>]*>/g,
    (match, base64) => {
      const buffer = Buffer.from(base64, 'base64');
      const placeholder = `__BASE64_${base64Imgs.length}__`;
      base64Imgs.push({ buffer, placeholder });
      return `<img data-temp-placeholder="${placeholder}" alt="">`;
    }
  );

  // Step 2: Combine Base64 + uploaded files
  const allFiles = [
    ...base64Imgs,
    ...embeddedFiles.map((f, i) => ({
      buffer: f.buffer,
      placeholder: `__UPLOAD_${i}__`,
    })),
  ];

  let processed = content;

  // Step 3: Upload each image and replace placeholder with public_id
  for (const file of allFiles) {
    try {
      const result = await uploadToCloudinary(file.buffer, 'embedded-image', 'uploads');
      const publicId = result.public_id;

      // Replace the temporary placeholder with final markup
      const placeholderRegex = new RegExp(`data-temp-placeholder="${file.placeholder}"`, 'g');
      processed = processed.replace(
        placeholderRegex,
        `data-public-id="${publicId}" src="/api/image/${publicId}"`
      );
    } catch (err) {
      console.error('Failed to upload embedded image:', err);
      // Remove failed image entirely
      processed = processed.replace(
        new RegExp(`<img[^>]*data-temp-placeholder="${file.placeholder}"[^>]*>`, 'g'),
        ''
      );
    }
  }

  return processed;
};

module.exports = { processEmbeddedImages };