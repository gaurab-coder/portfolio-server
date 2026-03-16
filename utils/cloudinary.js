

/**
 * @desc Cloudinary utility for uploading media (images, GIFs, videos)
 * @usage uploadToCloudinary(buffer, altText, folder, options) uploads media buffer to Cloudinary
 * @param {Buffer} buffer - Media buffer to upload
 * @param {string} altText - Alternative text/title for the media
 * @param {string} folder - Folder in Cloudinary to store the media (default: 'samachar')
 * @param {object} options - Additional options
 * @param {string} options.resourceType - Type of resource ('image', 'video', 'auto')
 * @param {number} options.retries - Number of retry attempts (default: 2)
 * @returns {Promise<{public_id: string, secure_url: string, resource_type: string, format: string}>}
 */

const cloudinary = require('cloudinary').v2;
const streamifier = require('streamifier');

// Configure Cloudinary with environment variables
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * @desc Determines the appropriate resource type based on mimetype
 * @param {string} mimetype - File mimetype
 * @returns {string} Cloudinary resource type ('image', 'video', or 'auto')
 */
const getResourceType = (mimetype) => {
  if (!mimetype) return 'auto';
  
  if (mimetype.startsWith('video/')) return 'video';
  if (mimetype.startsWith('image/')) {
    // GIFs should be uploaded as images to preserve animation
    return 'image';
  }
  
  return 'auto';
};

/**
 * @desc Uploads media buffer to Cloudinary with retry logic
 * @supports Images (JPEG, PNG, WebP), GIFs (animated), Videos (MP4, etc.)
 */
const uploadToCloudinary = (buffer, altText, folder = 'samachar', options = {}) => {
  const { resourceType = 'auto', retries = 2, mimetype = null } = options;
  
  return new Promise((resolve, reject) => {
    const attemptUpload = (attempt) => {
      // Determine resource type
      const finalResourceType = resourceType === 'auto' && mimetype 
        ? getResourceType(mimetype)
        : resourceType;

      // Build upload options
      const uploadOptions = {
        resource_type: finalResourceType,
        timeout: 120000,
        public_id: `${folder}/${Date.now()}`,
        context: `alt=${altText}`,
      };

      // Additional options for videos
      if (finalResourceType === 'video') {
        uploadOptions.eager = [
          { streaming_profile: "full_hd", format: "m3u8" }
        ];
        uploadOptions.eager_async = true;
      }

      // For GIFs, ensure animation is preserved
      if (mimetype === 'image/gif') {
        uploadOptions.flags = 'animated';
      }

      const uploadStream = cloudinary.uploader.upload_stream(
        uploadOptions,
        (error, result) => {
          if (error || !result) {
            console.error(`Cloudinary upload error (attempt ${attempt + 1}):`, error?.message || 'Unknown error');
            
            if (attempt < retries) {
              console.log(`Retrying upload, attempt ${attempt + 2} of ${retries + 1}`);
              return attemptUpload(attempt + 1);
            }
            
            return reject(new Error(`Failed to upload ${finalResourceType} after ${retries + 1} attempts: ${error?.message || 'Unknown error'}`));
          }

          console.log(`Successfully uploaded ${finalResourceType} to Cloudinary:`, result.public_id);
          
          resolve({
            public_id: result.public_id,
            secure_url: result.secure_url,
            resource_type: result.resource_type,
            format: result.format,
            altText
          });
        }
      );

      // Pipe buffer to Cloudinary upload stream
      streamifier.createReadStream(buffer).pipe(uploadStream);
    };

    attemptUpload(0);
  });
};

/**
 * @desc Deletes media from Cloudinary
 * @param {string} publicId - Cloudinary public_id
 * @param {string} resourceType - Type of resource ('image', 'video')
 * @returns {Promise<object>}
 */
const deleteFromCloudinary = (publicId, resourceType = 'image') => {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.destroy(publicId, { resource_type: resourceType }, (error, result) => {
      if (error) {
        console.error('Cloudinary delete error:', error.message);
        return reject(error);
      }
      resolve(result);
    });
  });
};

module.exports = { 
  uploadToCloudinary, 
  deleteFromCloudinary,
  getResourceType 
};