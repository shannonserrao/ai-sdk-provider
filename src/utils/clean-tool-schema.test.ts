import { describe, expect, it } from 'vitest';
import { cleanToolSchema } from './clean-tool-schema';

describe('cleanToolSchema', () => {
  it('should return undefined for null/undefined input', () => {
    expect(cleanToolSchema(undefined)).toBeUndefined();
    expect(cleanToolSchema(null as unknown as undefined)).toBeUndefined();
  });

  it('should strip $schema from root', () => {
    const schema = {
      type: 'object',
      properties: { name: { type: 'string' } },
      required: ['name'],
      $schema: 'http://json-schema.org/draft-07/schema#',
    };

    const result = cleanToolSchema(schema);
    expect(result).toStrictEqual({
      type: 'object',
      properties: { name: { type: 'string' } },
      required: ['name'],
    });
  });

  it('should strip additionalProperties', () => {
    const schema = {
      type: 'object',
      properties: { value: { type: 'string' } },
      required: ['value'],
      additionalProperties: false,
    };

    const result = cleanToolSchema(schema);
    expect(result).toStrictEqual({
      type: 'object',
      properties: { value: { type: 'string' } },
      required: ['value'],
    });
  });

  it('should strip both $schema and additionalProperties', () => {
    const schema = {
      type: 'object',
      properties: { value: { type: 'string' } },
      required: ['value'],
      additionalProperties: false,
      $schema: 'http://json-schema.org/draft-07/schema#',
    };

    const result = cleanToolSchema(schema);
    expect(result).toStrictEqual({
      type: 'object',
      properties: { value: { type: 'string' } },
      required: ['value'],
    });
  });

  it('should preserve supported properties', () => {
    const schema = {
      type: 'object',
      description: 'A test schema',
      required: ['name'],
      properties: {
        name: {
          type: 'string',
          description: 'The name',
          minLength: 1,
        },
        status: {
          type: 'string',
          enum: ['active', 'inactive'],
        },
        format_field: {
          type: 'string',
          format: 'date-time',
        },
      },
    };

    const result = cleanToolSchema(schema);
    expect(result).toStrictEqual({
      type: 'object',
      description: 'A test schema',
      required: ['name'],
      properties: {
        name: {
          type: 'string',
          description: 'The name',
          minLength: 1,
        },
        status: {
          type: 'string',
          enum: ['active', 'inactive'],
        },
        format_field: {
          type: 'string',
          format: 'date-time',
        },
      },
    });
  });

  it('should strip unsupported properties from nested objects', () => {
    const schema = {
      type: 'object',
      properties: {
        address: {
          type: 'object',
          properties: {
            street: {
              type: 'string',
              $schema: 'should-be-removed',
              title: 'Street Name',
            },
          },
          additionalProperties: false,
          $id: 'address-schema',
        },
      },
      $schema: 'http://json-schema.org/draft-07/schema#',
    };

    const result = cleanToolSchema(schema);
    expect(result).toStrictEqual({
      type: 'object',
      properties: {
        address: {
          type: 'object',
          properties: {
            street: {
              type: 'string',
            },
          },
        },
      },
    });
  });

  it('should handle array items', () => {
    const schema = {
      type: 'object',
      properties: {
        tags: {
          type: 'array',
          items: {
            type: 'string',
            $schema: 'should-be-removed',
          },
        },
      },
    };

    const result = cleanToolSchema(schema);
    expect(result).toStrictEqual({
      type: 'object',
      properties: {
        tags: {
          type: 'array',
          items: {
            type: 'string',
          },
        },
      },
    });
  });

  it('should handle anyOf/oneOf/allOf', () => {
    const schema = {
      type: 'object',
      properties: {
        value: {
          anyOf: [
            { type: 'string', $schema: 'remove-me' },
            { type: 'number', additionalProperties: true },
          ],
        },
      },
    };

    const result = cleanToolSchema(schema);
    expect(result).toStrictEqual({
      type: 'object',
      properties: {
        value: {
          anyOf: [{ type: 'string' }, { type: 'number' }],
        },
      },
    });
  });

  it('should convert const to enum', () => {
    const schema = {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          const: 'active',
        },
      },
    };

    const result = cleanToolSchema(schema);
    expect(result).toStrictEqual({
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['active'],
        },
      },
    });
  });

  it('should preserve nullable', () => {
    const schema = {
      type: 'string',
      nullable: true,
    };

    const result = cleanToolSchema(schema);
    expect(result).toStrictEqual({
      type: 'string',
      nullable: true,
    });
  });

  it('should strip all unsupported JSON Schema 7 properties', () => {
    const schema = {
      type: 'object',
      $schema: 'http://json-schema.org/draft-07/schema#',
      $id: 'test-id',
      $ref: '#/definitions/test',
      $defs: { test: { type: 'string' } },
      definitions: { test: { type: 'string' } },
      title: 'Test Schema',
      default: {},
      examples: [{}],
      additionalProperties: false,
      additionalItems: false,
      pattern: '^[a-z]+$',
      minimum: 0,
      maximum: 100,
      exclusiveMinimum: 0,
      exclusiveMaximum: 100,
      multipleOf: 5,
      maxLength: 100,
      minItems: 1,
      maxItems: 10,
      uniqueItems: true,
      minProperties: 1,
      maxProperties: 10,
      readOnly: true,
      writeOnly: false,
      contentMediaType: 'application/json',
      contentEncoding: 'utf-8',
      if: { type: 'string' },
      // biome-ignore lint/suspicious/noThenProperty: testing that 'then' is stripped from schema
      then: { type: 'number' },
      else: { type: 'boolean' },
      not: { type: 'null' },
      contains: { type: 'string' },
      patternProperties: { '^S_': { type: 'string' } },
      dependencies: { name: ['age'] },
      propertyNames: { minLength: 1 },
      properties: {
        name: { type: 'string' },
      },
      required: ['name'],
      description: 'A test',
    };

    const result = cleanToolSchema(schema);
    expect(result).toStrictEqual({
      type: 'object',
      properties: {
        name: { type: 'string' },
      },
      required: ['name'],
      description: 'A test',
    });
  });

  it('should handle empty schema', () => {
    const result = cleanToolSchema({});
    expect(result).toStrictEqual({});
  });

  it('should handle deeply nested schemas', () => {
    const schema = {
      type: 'object',
      properties: {
        level1: {
          type: 'object',
          properties: {
            level2: {
              type: 'object',
              properties: {
                value: {
                  type: 'string',
                  $schema: 'remove',
                  additionalProperties: false,
                },
              },
              additionalProperties: false,
            },
          },
          $schema: 'remove',
        },
      },
      $schema: 'http://json-schema.org/draft-07/schema#',
      additionalProperties: false,
    };

    const result = cleanToolSchema(schema);
    expect(result).toStrictEqual({
      type: 'object',
      properties: {
        level1: {
          type: 'object',
          properties: {
            level2: {
              type: 'object',
              properties: {
                value: {
                  type: 'string',
                },
              },
            },
          },
        },
      },
    });
  });
});
