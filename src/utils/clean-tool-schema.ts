/**
 * Cleans a JSON Schema 7 tool input schema by removing properties that are
 * unsupported by certain providers (notably Google Gemini 3 models).
 *
 * Google's Gemini API expects an OpenAPI 3.0-compatible subset of JSON Schema.
 * Properties like `$schema`, `additionalProperties`, `$id`, `$ref`, etc. are
 * not supported and cause 400 INVALID_ARGUMENT errors, especially with Gemini 3
 * models which enforce stricter validation than previous versions.
 *
 * This is modeled after the official @ai-sdk/google provider's
 * `convertJSONSchemaToOpenAPISchema` function.
 */
export function cleanToolSchema(
  schema: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
  if (schema == null) {
    return undefined;
  }

  return cleanSchemaNode(schema);
}

function cleanSchemaNode(
  node: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  // Preserve supported properties
  if (node.type !== undefined) {
    result.type = node.type;
  }

  if (node.description !== undefined) {
    result.description = node.description;
  }

  if (node.required !== undefined) {
    result.required = node.required;
  }

  if (node.enum !== undefined) {
    result.enum = node.enum;
  }

  if (node.format !== undefined) {
    result.format = node.format;
  }

  if (node.nullable !== undefined) {
    result.nullable = node.nullable;
  }

  if (node.minLength !== undefined) {
    result.minLength = node.minLength;
  }

  // Convert const to enum
  if (node.const !== undefined) {
    result.enum = [node.const];
  }

  // Recursively clean properties
  if (node.properties != null && typeof node.properties === 'object') {
    const properties = node.properties as Record<
      string,
      Record<string, unknown>
    >;
    const cleanedProperties: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(properties)) {
      if (value != null && typeof value === 'object') {
        cleanedProperties[key] = cleanSchemaNode(
          value as Record<string, unknown>,
        );
      }
    }
    result.properties = cleanedProperties;
  }

  // Recursively clean items
  if (node.items !== undefined) {
    if (Array.isArray(node.items)) {
      result.items = node.items.map((item) =>
        typeof item === 'object' && item != null
          ? cleanSchemaNode(item as Record<string, unknown>)
          : item,
      );
    } else if (typeof node.items === 'object' && node.items != null) {
      result.items = cleanSchemaNode(node.items as Record<string, unknown>);
    }
  }

  // Recursively clean allOf, anyOf, oneOf
  for (const key of ['allOf', 'anyOf', 'oneOf'] as const) {
    const value = node[key];
    if (Array.isArray(value)) {
      result[key] = value.map((item) =>
        typeof item === 'object' && item != null
          ? cleanSchemaNode(item as Record<string, unknown>)
          : item,
      );
    }
  }

  return result;
}
