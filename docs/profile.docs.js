// docs/profile.docs.js

module.exports = {
  "/api/profiles": {
    post: { 
      summary: "Create or update user profile (onboarding)",
      tags: ["Profile"],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              properties: {
                name: { type: "string", example: "Prakash Thapa" },
                bio: { type: "string", example: "Real estate investor in Kathmandu" },
                location: { type: "string", example: "Kathmandu, Nepal" },
                occupation: { type: "string", example: "Landlord" },
                hobbies: { type: "string", example: "Travel,Photography,Trekking" },
                altText: { type: "string" },
                removeProfilePicture: { type: "string", enum: ["true", "false"] },
                socialLinks: { type: "string", description: "JSON string of social URLs" },
                profilePicture: { type: "string", format: "binary" },
              },
            },
          },
        },
      },
      responses: {
        "200": {
          description: "Profile created/updated",
          content: { "application/json": { schema: { $ref: "#/components/schemas/PublicProfile" } } },
        },
        "401": { description: "Unauthorized" },
      },
    },

    get: {
      summary: "Get current user's own profile",
      tags: ["Profile"],
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "User's profile",
          content: { "application/json": { schema: { $ref: "#/components/schemas/PublicProfile" } } },
        },
        "401": { description: "Unauthorized" },
      },
    },

    patch: {
      summary: "Partially update current user's profile",
      tags: ["Profile"],
      security: [{ bearerAuth: [] }],
      requestBody: {
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              properties: {
                name: { type: "string" },
                bio: { type: "string" },
                location: { type: "string" },
                occupation: { type: "string" },
                hobbies: { type: "string" },
                socialLinks: { type: "string" },
                linkedin: { type: "string" },
                instagram: { type: "string" },
                github: { type: "string" },
                twitter: { type: "string" },
                altText: { type: "string" },
                profilePicture: { type: "string", format: "binary" },
              },
            },
          },
        },
      },
      responses: {
        "200": { description: "Profile updated", content: { "application/json": { schema: { $ref: "#/components/schemas/PublicProfile" } } } },
        "400": { description: "No fields provided" },
        "401": { description: "Unauthorized" },
      },
    },

    delete: {
      summary: "Delete current user's profile (soft delete)",
      tags: ["Profile"],
      security: [{ bearerAuth: [] }],
      responses: {
        "200": { description: "Profile deleted" },
        "404": { description: "Profile not found" },
        "401": { description: "Unauthorized" },
      },
    },
  },

  "/api/profiles/profile-picture": {
    delete: {
      summary: "Remove current profile picture",
      tags: ["Profile"],
      security: [{ bearerAuth: [] }],
      responses: {
        "200": { description: "Profile picture removed or none existed" },
        "401": { description: "Unauthorized" },
      },
    },
  },

  "/api/profiles/username/{username}": {
    get: {
      summary: "Get public profile by username",
      tags: ["Profile"],
      parameters: [
        { name: "username", in: "path", required: true, schema: { type: "string" } },
      ],
      responses: {
        "200": { description: "Public profile", content: { "application/json": { schema: { $ref: "#/components/schemas/PublicProfile" } } } },
        "403": { description: "Account deactivated or deleted" },
        "404": { description: "User or profile not found" },
      },
    },
  },

  "/api/profiles/{userId}": {
    get: {
      summary: "Get public profile by user ID",
      tags: ["Profile"],
      parameters: [
        { name: "userId", in: "path", required: true, schema: { type: "string" } },
      ],
      responses: {
        "200": { description: "Public profile", content: { "application/json": { schema: { $ref: "#/components/schemas/PublicProfile" } } } },
        "400": { description: "Invalid user ID" },
        "403": { description: "Account deactivated or deleted" },
        "404": { description: "Profile not found" },
      },
    },
  },

  "/api/profiles/me": {
  get: {
    summary: "Get current authenticated user's full profile",
    description: "Returns the complete profile including bio, picture, social links, and core user data (username, email, etc.)",
    tags: ["Profile"],
    security: [{ bearerAuth: [] }],
    responses: {
      "200": {
        description: "Full user profile",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/PublicProfile" }
          }
        }
      },
      "401": { description: "Unauthorized" }
    }
  },

  put: {
    summary: "Update current user's username and/or email",
    tags: ["Profile"],
    security: [{ bearerAuth: [] }],
    requestBody: {
      required: true,
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              username: { type: "string", example: "newusername" },
              email: { type: "string", format: "email", example: "new@email.com" }
            }
          }
        }
      }
    },
    responses: {
      "200": {
        description: "Username/email updated, returns full updated profile",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/PublicProfile" }
          }
        }
      },
      "400": { description: "No fields provided to update" },
      "401": { description: "Unauthorized" }
    }
  }
},
};

