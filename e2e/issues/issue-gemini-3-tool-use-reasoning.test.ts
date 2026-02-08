/**
 * Test for Gemini 3 models with tool use and reasoning configuration
 *
 * Issue: Gemini 3 models (google/gemini-3-pro, google/gemini-3-flash) return
 * 400 "Request contains an invalid argument" when using tools with reasoning.effort
 *
 * Root cause: Gemini 3 models do not support the reasoning.effort parameter
 * when tools are enabled. According to Google's documentation on thought signatures,
 * the reasoning parameter should be excluded for tool use scenarios.
 *
 * Fix: Automatically exclude reasoning config when:
 * - Model ID contains 'gemini-3' or 'gemini-pro-3'
 * - Tools are provided in the request
 *
 * @see https://ai.google.dev/gemini-api/docs/thought-signatures
 */
import { generateText, streamText, tool } from 'ai';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod/v4';
import { createOpenRouter } from '@/src';

vi.setConfig({
  testTimeout: 60_000,
});

const weatherTool = tool({
  description: 'Gets the current weather for a location',
  inputSchema: z.object({
    location: z.string().describe('The city and state, e.g. San Francisco, CA'),
  }),
  execute: async () => {
    return {
      temperature: 72,
      conditions: 'Sunny',
    };
  },
});

const calculatorTool = tool({
  description: 'Performs basic arithmetic operations',
  inputSchema: z.object({
    operation: z
      .enum(['add', 'subtract', 'multiply', 'divide'])
      .describe('The operation to perform'),
    a: z.number().describe('First number'),
    b: z.number().describe('Second number'),
  }),
  execute: async ({ operation, a, b }) => {
    switch (operation) {
      case 'add':
        return { result: a + b };
      case 'subtract':
        return { result: a - b };
      case 'multiply':
        return { result: a * b };
      case 'divide':
        return { result: a / b };
    }
  },
});

describe('Gemini 3 tool use with reasoning configuration', () => {
  it('should work with google/gemini-3-pro with tools and reasoning.effort', async () => {
    const openrouter = createOpenRouter({
      apiKey: process.env.OPENROUTER_API_KEY,
      baseUrl: `${process.env.OPENROUTER_API_BASE}/api/v1`,
    });

    const model = openrouter('google/gemini-3-pro');

    const response = await generateText({
      model,
      prompt: 'What is the weather in San Francisco?',
      tools: { weatherTool },
      providerOptions: {
        openrouter: {
          reasoning: { effort: 'medium' },
        },
      },
    });

    expect(response.text).toBeDefined();
    expect(response.text.length).toBeGreaterThan(0);

    const lowerText = response.text.toLowerCase();
    const hasWeatherInfo =
      lowerText.includes('72') ||
      lowerText.includes('sunny') ||
      lowerText.includes('weather') ||
      lowerText.includes('san francisco');
    expect(hasWeatherInfo).toBe(true);
  });

  it('should work with google/gemini-3-flash-preview with tools and reasoning.effort', async () => {
    const openrouter = createOpenRouter({
      apiKey: process.env.OPENROUTER_API_KEY,
      baseUrl: `${process.env.OPENROUTER_API_BASE}/api/v1`,
    });

    const model = openrouter('google/gemini-3-flash-preview');

    const response = await streamText({
      model,
      prompt: 'Calculate 15 multiplied by 8',
      tools: { calculatorTool },
      providerOptions: {
        openrouter: {
          reasoning: { effort: 'high' },
        },
      },
    });

    const text = await response.text;

    expect(text).toBeDefined();
    expect(text.length).toBeGreaterThan(0);

    const lowerText = text.toLowerCase();
    const hasCalculationResult =
      lowerText.includes('120') || lowerText.includes('result');
    expect(hasCalculationResult).toBe(true);
  });

  it('should work with multiple tools and reasoning.effort set to low', async () => {
    const openrouter = createOpenRouter({
      apiKey: process.env.OPENROUTER_API_KEY,
      baseUrl: `${process.env.OPENROUTER_API_BASE}/api/v1`,
    });

    const model = openrouter('google/gemini-3-pro');

    const response = await generateText({
      model,
      prompt:
        'What is the weather in New York? Also, calculate what 25 plus 17 equals.',
      tools: { weatherTool, calculatorTool },
      providerOptions: {
        openrouter: {
          reasoning: { effort: 'low' },
        },
      },
    });

    expect(response.text).toBeDefined();
    expect(response.text.length).toBeGreaterThan(0);
  });
});
