import { describe, expect, it } from 'vitest';
import type { LlmAnalysisInput, LlmCorrectionContext } from './llm-provider.interface.js';
import type { LogPattern } from './log-preprocessor.js';
import { buildCorrectionPrompt, buildPrompt } from './prompt.js';

function buildInput(patterns: LogPattern[]): LlmAnalysisInput {
  return {
    from: new Date('2026-01-01T00:00:00.000Z'),
    to: new Date('2026-01-02T00:00:00.000Z'),
    totalLogCount: patterns.reduce((sum, p) => sum + p.count, 0),
    patterns,
    truncated: false,
  };
}

describe('buildCorrectionPrompt', () => {
  it('includes the validation error so the LLM knows what to fix', () => {
    const correction: LlmCorrectionContext = {
      previousResponse: { summary: 42, findings: 'not-an-array' },
      validationError: 'summary: Expected string, received number',
    };

    const prompt = buildCorrectionPrompt(correction);

    expect(prompt).toContain('summary: Expected string, received number');
    expect(prompt).toContain('JSON corregido');
  });
});

describe('buildPrompt', () => {
  it('sends the masked sample, never the raw sampleMessages', () => {
    const pattern: LogPattern = {
      serviceId: 1,
      serviceName: 'checkout-api',
      level: 'ERROR',
      template: 'payment failed for <email>',
      count: 3,
      firstSeen: new Date('2026-01-01T00:00:00.000Z'),
      lastSeen: new Date('2026-01-01T01:00:00.000Z'),
      sampleMessages: ['payment failed for user@example.com'],
      maskedSample: 'payment failed for <email>',
    };

    const prompt = buildPrompt(buildInput([pattern]));

    expect(prompt).toContain('<email>');
    expect(prompt).not.toContain('user@example.com');
  });
});
