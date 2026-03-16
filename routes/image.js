



// routes/image.js
const express = require('express');
const cloudinary = require('cloudinary').v2;
const router = express.Router();
const fetch = global.fetch;

/**
 * @desc Configure Cloudinary
 */
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * @swagger
 * tags:
 *   name: Images
 *   description: Proxy and serve images and GIFs from Cloudinary
 */

/**
 * @swagger
 * /api/image/{publicId}:
 *   get:
 *     summary: Proxy images and GIFs from Cloudinary
 *     description: |
 *       Acts as a secure proxy to fetch media from Cloudinary using the public ID.
 *       Supports static images (JPEG, PNG, WebP) and animated GIFs.
 *       Adds aggressive caching headers (1 year).
 *     tags: [Images]
 *     parameters:
 *       - in: path
 *         name: publicId
 *         required: true
 *         schema:
 *           type: string
 *         description: The full Cloudinary public ID (can include folders)
 *         example: ads/1734188569295
 *     responses:
 *       200:
 *         description: Media successfully proxied
 *         content:
 *           image/jpeg:
 *             schema:
 *               type: string
 *               format: binary
 *           image/png:
 *             schema:
 *               type: string
 *               format: binary
 *           image/gif:
 *             schema:
 *               type: string
 *               format: binary
 *           image/webp:
 *             schema:
 *               type: string
 *               format: binary
 *       404:
 *         description: Media not found on Cloudinary
 *       500:
 *         description: Server error or failed to fetch from Cloudinary
 */

/**
 * Helper: Get image info and proper Cloudinary URL
 * @param {string} publicId - Cloudinary public_id
 * @returns {Promise<{url: string, contentType: string, format: string}>}
 */
const getImageInfo = async (publicId) => {
  try {
    const imageInfo = await cloudinary.api.resource(publicId, {
      resource_type: 'image'
    });
    
    // Determine content type based on format
    let contentType = 'image/jpeg'; // Default
    if (imageInfo.format === 'gif') {
      contentType = 'image/gif';
    } else if (imageInfo.format === 'png') {
      contentType = 'image/png';
    } else if (imageInfo.format === 'webp') {
      contentType = 'image/webp';
    }
    
    // For GIFs, use cloudinary.url to preserve animation
    // For other images, use secure_url directly
    const url = imageInfo.format === 'gif' 
      ? cloudinary.url(publicId, {
          secure: true,
          resource_type: 'image',
          format: 'gif',
          flags: 'animated' // Preserve animation
        })
      : imageInfo.secure_url;
    
    return {
      url,
      contentType,
      format: imageInfo.format
    };
  } catch (error) {
    throw new Error('Image not found in Cloudinary');
  }
};

/**
 * @desc Proxy images and GIFs from Cloudinary
 * @route GET /*
 * @access Public
 */
router.get('/*', async (req, res) => {
  try {
    const publicId = decodeURIComponent(req.params[0]);
    console.log('GET /api/image/:publicId: Request received', { publicId });

    // Get image info and proper URL
    const imageInfo = await getImageInfo(publicId);
    console.log('Image info retrieved:', {
      publicId,
      format: imageInfo.format,
      contentType: imageInfo.contentType
    });

    // Fetch from Cloudinary
    const response = await fetch(imageInfo.url);

    if (!response.ok) {
      console.error('Failed to fetch image content:', {
        publicId,
        url: imageInfo.url,
        status: response.status,
        statusText: response.statusText,
      });
      return res.status(response.status).json({
        message: 'Failed to fetch image from Cloudinary',
        status: response.status,
        url: imageInfo.url,
      });
    }

    // Convert response to buffer
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Set appropriate headers
    res.setHeader('Content-Type', imageInfo.contentType);
    res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year
    res.setHeader('Content-Length', buffer.length);

    // For GIFs, ensure no compression that could break animation
    if (imageInfo.format === 'gif') {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    }

    // Send image buffer to client
    res.send(buffer);

    console.log('Image served successfully:', {
      publicId,
      format: imageInfo.format,
      size: buffer.length
    });

  } catch (error) {
    console.error('GET /api/image/:publicId: Error', {
      publicId: req.params[0],
      error: error.message,
    });
    
    if (error.message === 'Image not found in Cloudinary') {
      return res.status(404).json({ 
        message: 'Image not found',
        publicId: req.params[0]
      });
    }
    
    res.status(500).json({ 
      message: 'Failed to fetch image', 
      error: error.message 
    });
  }
});

/**
 * Optional: Direct redirect endpoint (faster, uses less server bandwidth)
 * Use this if you want maximum performance and don't mind a redirect
 */
router.get('/redirect/*', async (req, res) => {
  try {
    const publicId = decodeURIComponent(req.params[0]);
    console.log('GET /api/image/redirect/:publicId: Request received', { publicId });

    // Get image info
    const imageInfo = await getImageInfo(publicId);

    // Set cache headers before redirect
    res.setHeader('Cache-Control', 'public, max-age=31536000');

    // Redirect to Cloudinary URL
    res.redirect(imageInfo.url);

    console.log('Redirected to Cloudinary:', {
      publicId,
      format: imageInfo.format
    });

  } catch (error) {
    console.error('GET /api/image/redirect/:publicId: Error', {
      publicId: req.params[0],
      error: error.message,
    });
    
    if (error.message === 'Image not found in Cloudinary') {
      return res.status(404).json({ 
        message: 'Image not found',
        publicId: req.params[0]
      });
    }
    
    res.status(500).json({ 
      message: 'Failed to fetch image', 
      error: error.message 
    });
  }
});

module.exports = router;