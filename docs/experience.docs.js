// docs/experience.docs.js
module.exports = {
  "/api/experience": {
    get: {
      summary: "Get all experiences (public)",
      tags: ["Experience"],
      responses: { "200": { description: "List of experiences" } }
    },
    post: {
      summary: "Create experience (admin)",
      tags: ["Experience"],
      security: [{ bearerAuth: [] }],
      requestBody: {
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["type", "title", "startDate"],
              properties: {
                type: { type: "string", enum: ["work", "education", "certification"] },
                title: { type: "string" },
                company: { type: "string" },
                location: { type: "string" },
                startDate: { type: "string", format: "date" },
                endDate: { type: "string", format: "date" },
                current: { type: "boolean" },
                description: { type: "string" },
                order: { type: "integer" }
              }
            }
          }
        }
      },
      responses: { "201": { description: "Created" } }
    }
  },
  "/api/experience/{id}": {
    put: { summary: "Update experience (admin)", tags: ["Experience"], security: [{ bearerAuth: [] }] },
    delete: { summary: "Delete experience (admin)", tags: ["Experience"], security: [{ bearerAuth: [] }] }
  },
  "/api/experience/id/{id}": {
    get: { summary: "Get single experience by ID (public)", tags: ["Experience"] }
  },
  "/api/experience/admin": {
    get: { summary: "Get all experiences (admin)", tags: ["Experience"], security: [{ bearerAuth: [] }] }
  },
  "/api/experience/admin/search": {
    get: { summary: "Search experiences (admin)", tags: ["Experience"], security: [{ bearerAuth: [] }] }
  }
};