 // docs/termsAndConditions.docs.js

module.exports = {
  "/api/terms-and-conditions": {
    get: {
      summary: "Get public Terms and Conditions page content",
      tags: ["Terms & Conditions"],
      responses: {
        "200": {
          description: "Terms and Conditions content in Nepali and English",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/TermsAndConditions"
              }
            }
          }
        },
        "404": {
          description: "Terms and Conditions not found"
        }
      }
    },

    post: {
      summary: "Create or update Terms and Conditions page (Superadmin only)",
      tags: ["Terms & Conditions"],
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
          description: "Terms and Conditions saved successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  message: { type: "string" },
                  termsAndConditions: { $ref: "#/components/schemas/TermsAndConditions" }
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

  "/api/terms-and-conditions/admin": {
    get: {
      summary: "Get Terms and Conditions content for admin editing",
      tags: ["Terms & Conditions"],
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "Terms and Conditions content (empty defaults if not exists)",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/TermsAndConditions"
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