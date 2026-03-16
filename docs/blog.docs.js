module.exports = {
  "/api/blogs": {
    get: {
      summary: "Get list of published blog posts (public)",
      tags: ["Blog"],
      parameters: [
        { in: "query", name: "page", schema: { type: "integer", default: 1 } },
        { in: "query", name: "limit", schema: { type: "integer", default: 12 } },
        { in: "query", name: "category", schema: { type: "string" } },
        { in: "query", name: "tag", schema: { type: "string" } },
        { in: "query", name: "search", schema: { type: "string" } },
        { in: "query", name: "featured", schema: { type: "string", enum: ["true"] } },
        { in: "query", name: "series", schema: { type: "string" } },
      ],
      responses: {
        "200": {
          description: "Paginated list of published blogs",
          content: {
            "application/json": { 
              schema: {
                type: "object",
                properties: {
                  blogs: { type: "array", items: { $ref: "#/components/schemas/BlogSummary" } },
                  total: { type: "integer" },
                  page: { type: "integer" },
                  pages: { type: "integer" }
                }
              }
            }
          }
        }
      }
    },

    post: {
      summary: "Create a new blog post (Admin only)",
      tags: ["Blog"],
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              required: ["title", "content", "category", "author"],
              properties: {
                title: { type: "string" },
                slug: { type: "string" },
                summary: { type: "string" },
                content: { type: "string", description: "TipTap rich HTML content" },
                metaDescription: { type: "string" },
                category: { type: "string", enum: [
                  'Web Development', 'Mobile Development', 'Data Science', 'Machine Learning',
                  'DevOps', 'Cloud Computing', 'Cybersecurity', 'Programming', 'Tutorials',
                  'Career', 'Tools & Resources', 'News & Updates', 'Opinion', 'Case Study', 'Other'
                ]},
                tags: { type: "string", description: "JSON string of tags array" },
                author: { type: "string" },
                thumbnail: { type: "string", format: "binary" },
                thumbnailAlt: { type: "string" },
                embeddedImages: {
                  type: "array",
                  items: { type: "string", format: "binary" },
                  description: "Images embedded in content (up to 50)"
                },
                isPublished: { type: "string", enum: ["true", "false"] },
                isFeatured: { type: "string", enum: ["true", "false"] },
                seriesName: { type: "string" },
                seriesPart: { type: "string" },
                seriesTotalParts: { type: "string" }
              }
            }
          }
        }
      },
      responses: {
        "201": { description: "Blog created successfully" },
        "400": { description: "Validation error" },
        "401": { description: "Unauthorized" }
      }
    }
  },

  "/api/blogs/{slug}": {
    get: {
      summary: "Get a single published blog post by slug",
      tags: ["Blog"],
      parameters: [
        { in: "path", name: "slug", required: true, schema: { type: "string" } }
      ],
      responses: {
        "200": { description: "Blog post details", content: { "application/json": { schema: { $ref: "#/components/schemas/Blog" } } } },
        "404": { description: "Not found" }
      }
    }
  },

  "/api/blogs/{id}": {
    put: {
      summary: "Update a blog post (Admin only)",
      tags: ["Blog"],
      security: [{ bearerAuth: [] }],
      parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }],
      requestBody: {
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              properties: {
                // Same properties as POST
                title: { type: "string" },
                // ... (repeat relevant fields)
                thumbnail: { type: "string", format: "binary" },
                embeddedImages: { type: "array", items: { type: "string", format: "binary" } }
              }
            }
          }
        }
      },
      responses: { "200": { description: "Blog updated" } }
    },

    delete: {
      summary: "Delete a blog post (Admin only)",
      tags: ["Blog"],
      security: [{ bearerAuth: [] }],
      parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }],
      responses: { "204": { description: "Deleted successfully" } }
    }
  },

  "/api/blogs/admin/blogs": {
    get: {
      summary: "Get all blog posts for admin panel",
      tags: ["Blog"],
      security: [{ bearerAuth: [] }],
      parameters: [
        { in: "query", name: "page", schema: { type: "integer" } },
        { in: "query", name: "limit", schema: { type: "integer" } },
        { in: "query", name: "category", schema: { type: "string" } },
        { in: "query", name: "tag", schema: { type: "string" } },
        { in: "query", name: "search", schema: { type: "string" } }
      ],
      responses: { "200": { description: "Paginated list of all blogs (published + drafts)" } }
    }
  },

  "/api/blogs/admin/blogs/{id}": {
    get: {
      summary: "Get single blog post for admin editing",
      tags: ["Blog"],
      security: [{ bearerAuth: [] }],
      parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }],
      responses: { "200": { description: "Full blog post" } }
    }
  }
};