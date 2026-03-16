// docs/skill.docs.js
module.exports = {
  "/api/skills": {
    get: {
      summary: "Get all skills (public)",
      tags: ["Skills"],
      responses: { "200": { description: "List of skills" } }
    },
    post: {
      summary: "Create skill (admin)",
      tags: ["Skills"],
      security: [{ bearerAuth: [] }],
      requestBody: {
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["name"],
              properties: {
                name: { type: "string" },
                proficiency: { type: "integer", minimum: 0, maximum: 100 },
                category: { type: "string", enum: ["frontend", "backend", "tools", "other"] },
                icon: { type: "string" },
                order: { type: "integer" }
              }
            }
          }
        }
      },
      responses: { "201": { description: "Created" } }
    }
  },
  "/api/skills/{id}": {
    put: { summary: "Update skill (admin)", tags: ["Skills"], security: [{ bearerAuth: [] }] },
    delete: { summary: "Delete skill (admin)", tags: ["Skills"], security: [{ bearerAuth: [] }] }
  },
  "/api/skills/id/{id}": { get: { summary: "Get skill by ID (public)", tags: ["Skills"] } },
  "/api/skills/category/{category}": { get: { summary: "Get skills by category (public)", tags: ["Skills"] } },
  "/api/skills/admin": { get: { summary: "Get all skills (admin)", tags: ["Skills"], security: [{ bearerAuth: [] }] } },
  "/api/skills/admin/search": { get: { summary: "Search skills (admin)", tags: ["Skills"], security: [{ bearerAuth: [] }] } }
};