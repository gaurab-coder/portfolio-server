// docs/notifications.docs.js

module.exports = {
  "/api/notifications": {
    get: {
      summary: "Get all notifications for current user",
      tags: ["Notifications"],
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "List of all notifications (read + unread)",
          content: {
            "application/json": {
              schema: {
                type: "array",
                items: {
                  $ref: "#/components/schemas/Notification"
                }
              }
            }
          }
        },
        "401": {
          description: "Unauthorized"
        }
      }
    }
  },

  "/api/notifications/{id}/read": {
    patch: {
      summary: "Mark a specific notification as read",
      tags: ["Notifications"],
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: { type: "string" },
          description: "Notification ID"
        }
      ],
      responses: {
        "200": {
          description: "Notification marked as read"
        },
        "404": {
          description: "Notification not found or unauthorized"
        },
        "401": {
          description: "Unauthorized"
        }
      }
    }
  },

  "/api/notifications/unread/count": {
    get: {
      summary: "Get current unread notifications count",
      tags: ["Notifications"],
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "Unread count",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  count: { type: "integer", example: 5 }
                }
              }
            }
          }
        },
        "401": {
          description: "Unauthorized"
        }
      }
    }
  },

  "/api/notifications/unread": {
    get: {
      summary: "Get list of unread notifications only",
      tags: ["Notifications"],
      security: [{ bearerAuth: [] }],
      responses: {
        "200": {
          description: "List of unread notifications (newest first)",
          content: {
            "application/json": {
              schema: {
                type: "array",
                items: {
                  $ref: "#/components/schemas/Notification"
                }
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