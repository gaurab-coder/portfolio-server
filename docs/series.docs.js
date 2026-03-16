module.exports = {
 "/api/series": {
  get: {
    summary: "Get list of published series (public)",
    tags: ["Series"],
    parameters: [
      { in: "query", name: "page", schema: { type: "integer", default: 1 } },
      { in: "query", name: "limit", schema: { type: "integer", default: 12 } },
      { in: "query", name: "category", schema: { type: "string" } },
      { in: "query", name: "search", schema: { type: "string" } }
    ],
    responses: {
      "200": {
        description: "Paginated list of published series"
      }
    }
  },
  post: {
    summary: "Create a new series (Admin only)",
    tags: ["Series"],
    security: [{ bearerAuth: [] }],
    requestBody: {
      required: true,
      content: {
        "multipart/form-data": {
          schema: {
            type: "object",
            required: ["title", "category", "author"],
            properties: {
              title: { type: "string" },
              description: { type: "string" },
              category: { type: "string", enum: [ 'Web Development', 'Mobile Development', 'Data Science', 'Machine Learning',
                  'DevOps', 'Cloud Computing', 'Cybersecurity', 'Programming', 'Tutorials',
                  'Career', 'Tools & Resources', 'News & Updates', 'Opinion', 'Case Study', 'Other'] },
              author: { type: "string" },
              totalParts: { type: "string" },
              thumbnail: { type: "string", format: "binary" },
              thumbnailAlt: { type: "string" },
              isPublished: { type: "string", enum: ["true", "false"] }
            }
          }
        }
      }
    },
    responses: { "201": { description: "Series created" } }
  }
},

"/api/series/{slug}": {
  get: {
    summary: "Get a published series by slug",
    tags: ["Series"],
    parameters: [{ in: "path", name: "slug", required: true, schema: { type: "string" } }],
    responses: { "200": { description: "Series details" } }
  }
},

"/api/series/{id}": {
  put: { /* similar to POST body */ },
  delete: { summary: "Delete series (Admin only)", security: [{ bearerAuth: [] }] }
},

"/api/series/admin/series": {
  get: { summary: "Get all series for admin", security: [{ bearerAuth: [] }] }
},

"/api/series/admin/series/{id}": {
  get: { summary: "Get single series for admin editing", security: [{ bearerAuth: [] }] }
}
};