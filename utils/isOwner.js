/**
 * @desc Utility to determine ownership of a room
 * @usage Adds an `isOwner` boolean property to a room or list of rooms based on the current user
 * @param {Object} room - Room object, expected to have `postedBy._id`
 * @param {string} userId - ID of the current authenticated user
 * @returns {Object} Room object with `isOwner` property
 */
const addIsOwner = (room, userId) => {
  const isOwner = userId && room.postedBy && room.postedBy._id
    ? room.postedBy._id.toString() === userId.toString()
    : false;
  return { ...room, isOwner };
};

/**
 * @desc Applies `isOwner` to an array of rooms
 * @param {Array} rooms - Array of room objects
 * @param {string} userId - ID of the current authenticated user
 * @returns {Array} Array of rooms with `isOwner` property
 */
const addIsOwnerToRooms = (rooms, userId) => {
  return rooms.map(room => addIsOwner(room, userId));
};

module.exports = { addIsOwner, addIsOwnerToRooms };
