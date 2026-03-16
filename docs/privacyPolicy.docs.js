// docs/privacyPolicy.docs.js

module.exports = {
  "/api/privacy-policy": {
    get: {
      summary: "Get public Privacy Policy page content",
      tags: ["Privacy Policy"],
      responses: {
        "200": {
          description: "Privacy Policy content in Nepali and English",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/PrivacyPolicy"
              }
            }
          } 
        },
        "404": {
          description: "Privacy Policy not found"
        }
      }
    },

    post: {
      summary: "Create or update Privacy Policy page (Superadmin only)",
      tags: ["Privacy Policy"],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              properties: {
                nepaliContent: {
                  type: "string",
                  description: "Rich text content in Nepali (TipTap HTML)"
                },
                englishContent: {
                  type: "string",
                  description: "Rich text content in English (optional)"
                },
                embeddedImages: {
                  type: "array",
                  items: { type: "string", format: "binary" },
                  description: "Embedded images from TipTap editor (up to 20)"
                }
              },
              required: ["nepaliContent"]
            }
          }
        }
      },
      responses: {
        "200": {
          description: "Privacy Policy saved successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  message: { type: "string" },
                  privacyPolicy: { $ref: "#/components/schemas/PrivacyPolicy" }
                }
              }
            }
          }
        },
        "400": {
          description: "Nepali content is required"
        },
        "401": {
          description: "Unauthorized"
        }
      }
    }
  },

  "/api/privacy-policy/admin": {
    get: {
      summary: "Get Privacy Policy content for admin editing",
      tags: ["Privacy Policy"],
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "Privacy Policy content (empty defaults if not exists)",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/PrivacyPolicy"
              }
            }
          }
        },
        "401": {
          description: "Unauthorized"
        }
      }
    }
  }
};