module.exports = {
  "/api/about-me": {
    get: {
      summary: "Get public About Me page content",
      tags: ["About Me"],
      responses: {
        "200": {
          description: "About Me content in Nepali and English",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/AboutMe"
              }
            }
          }
        },
        "404": {
          description: "About Me page not found"
        }
      }
    },

    post: {
      summary: "Create or update About Me page (Admin only)",
      tags: ["About Me"],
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
          description: "About Me page saved successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  message: { type: "string" },
                  about: { $ref: "#/components/schemas/AboutMe" }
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

  "/api/about-me/admin": {
    get: {
      summary: "Get About Me content for admin editing",
      tags: ["About Me"],
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "About Me content (empty defaults if not exists)",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/AboutMe"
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