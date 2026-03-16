 // services/profile.service.js

const cloudinary = require('cloudinary').v2;
const sanitizeHtml = require('sanitize-html');
const { Profile } = require('../models/Profile');

const User = require('../models/User');
const AppError = require('../errors/appError');
const { uploadToCloudinary } = require('../utils/cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const getCustomImageUrl = (publicId) =>
  `${process.env.API_BASE_URL}/api/image/${publicId}`;

const sanitizeInput = (input = '') =>
  sanitizeHtml(input, {
    allowedTags: ['b', 'i', 'em', 'strong', 'a', 'p', 'ul', 'li'],
    allowedAttributes: { a: ['href'] },
  });

function parseHobbies(hobbies) {
  let arr = [];

  if (Array.isArray(hobbies)) {
    arr = hobbies;
  } else if (typeof hobbies === 'string') {
    try {
      
      arr = JSON.parse(hobbies);
      if (!Array.isArray(arr)) arr = [];
    } catch (e) {
      
      arr = hobbies.split(',').map(h => h.trim());
    }
  }

  return arr.map(sanitizeInput).filter(Boolean);
}



const parseSocialLinks = (socialLinks, reqBody) => {
  const base = { linkedin: '', instagram: '', github: '', twitter: '' };

  if (!socialLinks && !reqBody.linkedin && !reqBody.instagram && !reqBody.github && !reqBody.twitter) {
    return base;
  }

  try {
    if (socialLinks) {
      const parsed = JSON.parse(socialLinks);
      return {
        linkedin: parsed.linkedin ? sanitizeInput(parsed.linkedin) : '',
        instagram: parsed.instagram ? sanitizeInput(parsed.instagram) : '',
        github: parsed.github ? sanitizeInput(parsed.github) : '',
        twitter: parsed.twitter ? sanitizeInput(parsed.twitter) : '',
      };
    }
  } catch {}

  // Fallback to individual fields
  return {
    linkedin: reqBody.linkedin ? sanitizeInput(reqBody.linkedin) : '',
    instagram: reqBody.instagram ? sanitizeInput(reqBody.instagram) : '',
    github: reqBody.github ? sanitizeInput(reqBody.github) : '',
    twitter: reqBody.twitter ? sanitizeInput(reqBody.twitter) : '',
  };
};

const handleProfilePicture = async (req, existingProfile, altText, name) => {
  let profilePicture = existingProfile?.profilePicture || null;

  if (req.body.removeProfilePicture === 'true' && profilePicture?.public_id) {
    await cloudinary.uploader.destroy(profilePicture.public_id);
    return null;
  }

  if (req.file) {
    if (profilePicture?.public_id) {
      await cloudinary.uploader.destroy(profilePicture.public_id);
    }
    const alt = altText ? sanitizeInput(altText) : `${name || 'User'} profile picture`;
    const { public_id } = await uploadToCloudinary(req.file.buffer, alt, 'profiles');
    return { public_id, altText: alt };
  }

  return profilePicture;
};

const buildProfileResponse = (profile, user) => ({
  userId: user._id,
  username: user.username,
  name: profile.name || '',
  bio: profile.bio || '',
  location: profile.location || '',
  occupation: profile.occupation || '',
  hobbies: profile.hobbies || [],
  socialLinks: profile.socialLinks || { linkedin: '', instagram: '', github: '', twitter: '' },
  profilePicture: profile.profilePicture
    ? {
        url: getCustomImageUrl(profile.profilePicture.public_id),
        public_id: profile.profilePicture.public_id,
        altText: profile.profilePicture.altText || `${profile.name || 'User'} profile picture`,
      }
    : null,
  isVerified: user.isVerified,
  status: user.status,
});

exports.createOrUpdate = async (req) => {
  const userId = req.user.id;
  const {
    name,
    bio,
    location,
    occupation,
    hobbies,
    altText,
    removeProfilePicture,
    socialLinks,
  } = req.body;

  const sanitized = {
    name: name ? sanitizeInput(name) : '',
    bio: bio ? sanitizeInput(bio) : '',
    location: location ? sanitizeInput(location) : '',
    occupation: occupation ? sanitizeInput(occupation) : '',
    hobbies: parseHobbies(hobbies),
    socialLinks: parseSocialLinks(socialLinks, req.body),
  };

  const existingProfile = await Profile.findOne({ userId });
  const profilePicture = await handleProfilePicture(req, existingProfile, altText, sanitized.name);

  const profile = await Profile.findOneAndUpdate(
    { userId },
    {
      userId,
      ...sanitized,
      ...(profilePicture !== undefined && { profilePicture }),
    },
    { upsert: true, new: true, runValidators: true }
  );

  await User.findByIdAndUpdate(userId, { isOnboarded: true });

  const user = await User.findById(userId).select('username isVerified status').lean();
  if (!user) throw new AppError('User not found', 404);

  return buildProfileResponse(profile, user);
};

exports.getOwn = async (userId) => {
  const profile = await Profile.findOne({ userId }).lean();
  const user = await User.findById(userId).select('username isVerified status').lean();
  if (!user) throw new AppError('User not found', 404);

  if (!profile) {
    return {
      userId: user._id,
      username: user.username,
      name: '',
      bio: '',
      location: '',
      occupation: '',
      hobbies: [],
      socialLinks: { linkedin: '', instagram: '', github: '', twitter: '' },
      profilePicture: null,
      isVerified: user.isVerified,
      status: user.status,
    };
  }

  return buildProfileResponse(profile, user);
};

exports.updatePartial = async (req) => {
  const userId = req.user.id;
  const profile = await Profile.findOne({ userId });
  if (!profile) throw new AppError('Profile not found', 404);

  const updateData = {};

  ['name', 'bio', 'location', 'occupation'].forEach((field) => {
    if (req.body[field] !== undefined) updateData[field] = sanitizeInput(req.body[field]);
  });

  if (req.body.hobbies !== undefined) updateData.hobbies = parseHobbies(req.body.hobbies);

  if (req.body.socialLinks || Object.keys(req.body).some(k => ['linkedin', 'instagram', 'github', 'twitter'].includes(k))) {
    updateData.socialLinks = {
      ...profile.socialLinks,
      ...parseSocialLinks(req.body.socialLinks, req.body),
    };
  }

  const newPicture = await handleProfilePicture(req, profile, req.body.altText, updateData.name || profile.name);
  if (newPicture !== undefined) updateData.profilePicture = newPicture;

  if (Object.keys(updateData).length === 0) throw new AppError('No fields to update', 400);

  const updated = await Profile.findOneAndUpdate(
    { userId },
    { $set: updateData },
    { new: true }
  );

  const user = await User.findById(userId).select('username isVerified status').lean();
  return buildProfileResponse(updated, user);
};

exports.removePicture = async (userId) => {
  const profile = await Profile.findOne({ userId });
  if (!profile) throw new AppError('Profile not found', 404);

  if (profile.profilePicture?.public_id) {
    await cloudinary.uploader.destroy(profile.profilePicture.public_id);
    profile.profilePicture = null;
    await profile.save();
    return { message: 'Profile picture removed' };
  }
  return { message: 'No picture to remove' };
};

exports.getPublicByUsername = async (username) => {
  const user = await User.findOne({ username }).select('username isVerified status _id').lean();
  if (!user) throw new AppError('User not found', 404);
  if (['deactivated', 'deleted'].includes(user.status)) {
    throw new AppError('Account unavailable', 403);
  }

  const profile = await Profile.findOne({ userId: user._id }).lean();
  if (!profile) throw new AppError('Profile not found', 404);

  return buildProfileResponse(profile, user);
};

exports.getPublicById = async (userId) => {
  const profile = await Profile.findOne({ userId })
    .populate('userId', 'username isVerified status')
    .lean();

  if (!profile) throw new AppError('Profile not found', 404);
  if (['deactivated', 'deleted'].includes(profile.userId.status)) {
    throw new AppError('Account unavailable', 403);
  }

  return buildProfileResponse(profile, profile.userId);
};

exports.deleteProfile = async (userId) => {
  const profile = await Profile.findOne({ userId });
  if (!profile) throw new AppError('Profile not found', 404);

  if (profile.profilePicture?.public_id) {
    await cloudinary.uploader.destroy(profile.profilePicture.public_id);
  }

  await Profile.deleteOne({ userId });
  return { message: 'Profile deleted successfully' };
};




/**
 * GET /api/profiles/me - Returns the full profile (same as GET /api/profiles)
 */
exports.getMe = async (userId) => {
  return exports.getOwn(userId); // Reuse getOwn logic — returns full PublicProfile shape
};

/**
 * PUT /api/profiles/me - Update username/email, then return full updated profile
 */
exports.updateMe = async (userId, { username, email }) => {
  if (!username && !email) {
    throw new AppError('Please provide username or email to update', 400);
  }

  const updates = {};
  if (username) updates.username = username;
  if (email) updates.email = email;

  const user = await User.findByIdAndUpdate(
    userId,
    updates,
    { new: true, runValidators: true }
  );

  if (!user) throw new AppError('User not found', 404);

  // Return full profile after updating core user fields
  return exports.getOwn(userId);
};