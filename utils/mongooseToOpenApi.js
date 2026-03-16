// utils/mongooseToOpenApi.js

function mongooseToOpenApi(schema, options = {}) {
  const { exclude = [], includeVirtuals = false } = options;

  const properties = {};
  const required = [];

  schema.eachPath((path, schemaType) => {
    if (exclude.includes(path)) return;
    if (path === '_id' || path === '__v') {
      // Always include _id, skip __v
      if (path === '__v') return;
    }

    let property = {};

    if (schemaType.instance === 'ObjectID') {
      property.type = 'string';
      property.format = 'objectid';
      property.example = '60d5ecb74b7b9c001f2b5c8d';
    } else if (schemaType.instance === 'String') {
      property.type = 'string';
      if (schemaType.enumValues?.length > 0) {
        property.enum = schemaType.enumValues;
      }
      if (schemaType.options.trim) property.example = 'Example text';
    } else if (schemaType.instance === 'Boolean') {
      property.type = 'boolean';
      property.example = schemaType.options.default ?? false;
    } else if (schemaType.instance === 'Date') {
      property.type = 'string';
      property.format = 'date-time';
    } else if (schemaType.instance === 'Number') {
      property.type = 'number';
    } else {
      property.type = 'string'; // fallback
    }

    // Handle required
    if (schemaType.isRequired) {
      required.push(path);
    }

    // Default value as example
    if (schemaType.options.default !== undefined) {
      property.example = schemaType.options.default;
    }

    properties[path] = property;
  });

  // Add timestamps if enabled
  if (schema.options.timestamps) {
    properties.createdAt = { type: 'string', format: 'date-time' };
    properties.updatedAt = { type: 'string', format: 'date-time' };
  }

  return {
    type: 'object',
    properties,
    ...(required.length > 0 && { required }),
  };
}

module.exports = { mongooseToOpenApi };