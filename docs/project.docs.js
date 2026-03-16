// docs/project.docs.js
const { mongooseToOpenApi } = require('../utils/mongooseToOpenApi');
const { ProjectSchema } = require('../models/Project');

module.exports = {
  "/api/projects": {
    get: {
      summary: "Get all published projects (public)",
      tags: ["Projects"],
      responses: {
        "200": {
          description: "List of published projects",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  projects: {
                    type: "array",
                    items: { $ref: "#/components/schemas/Project" }
                  }
                }
              }
            }
          }
        }
      }
    },

    post: {
      summary: "Create a new project (Admin only)",
      tags: ["Projects"],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              required: ["title", "description"],
              properties: {
                title: { type: "string" },
                description: { type: "string", description: "TipTap HTML content with possible base64 images" },
                liveUrl: { type: "string" },
                repoUrl: { type: "string" },
                technologies: { type: "string", description: "JSON string of array" },
                thumbnail: { type: "string", format: "binary" },
                embeddedImages: {
                  type: "array",
                  items: { type: "string", format: "binary" },
                  maxItems: 10
                },
                featured: { type: "string", enum: ["true", "false"] },
                order: { type: "string" },
                isPublished: { type: "string", enum: ["true", "false"] }
              }
            }
          }
        }
      },
      responses: {
        "201": { description: "Project created" },
        "400": { description: "Validation error" }
      }
    }
  },

  "/api/projects/slug/{slug}": {
    get: {
      summary: "Get single project by slug (public)",
      tags: ["Projects"],
      parameters: [{ in: "path", name: "slug", required: true, schema: { type: "string" } }],
      responses: {
        "200": { description: "Project details", content: { "application/json": { schema: { $ref: "#/components/schemas/Project" } } } },
        "404": { description: "Not found" }
      }
    }
  },

  "/api/projects/{id}": {
    put: {
      summary: "Update project (Admin only)",
      tags: ["Projects"],
      security: [{ bearerAuth: [] }],
      parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }],
      requestBody: {
        content: { "multipart/form-data": { schema: { type: "object", properties: { /* same as POST */ } } } }
      },
      responses: { "200": { description: "Updated" } }
    },
    delete: {
      summary: "Delete project (Admin only)",
      tags: ["Projects"],
      security: [{ bearerAuth: [] }],
      parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }],
      responses: { "204": { description: "Deleted" } }
    }
  },

  "/api/projects/admin": {
    get: {
      summary: "Get all projects for admin (including drafts)",
      tags: ["Projects"],
      security: [{ bearerAuth: [] }],
      responses: { "200": { description: "List of all projects" } }
    }
  },

  "/api/projects/admin/search": {
    get: {
      summary: "Search projects (Admin only)",
      tags: ["Projects"], 
      security: [{ bearerAuth: [] }],
      parameters: [
        { in: "query", name: "q", schema: { type: "string" } },
        { in: "query", name: "page", schema: { type: "integer", default: 1 } },
        { in: "query", name: "limit", schema: { type: "integer", default: 10 } }
      ],
      responses: { "200": { description: "Search results" } }
    }
  }
};