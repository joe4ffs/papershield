import type { AnalysisResult } from '../ai/schemas';
import { sourceQuote } from './quoteMatch';
export function verifyEvidence(
  result: AnalysisResult,
  approvedText: string,
): AnalysisResult {
  const verify = <
    T extends { evidence?: { quote: string; verified?: boolean } },
  >(
    item: T,
  ): T => ({
    ...item,
    evidence: item.evidence
      ? {
          quote:
            sourceQuote(approvedText, item.evidence.quote) ??
            item.evidence.quote,
          verified:
            sourceQuote(approvedText, item.evidence.quote) !== undefined,
        }
      : undefined,
  });
  return {
    ...result,
    findings: result.findings.map(verify),
    possibleIssues: result.possibleIssues.map(verify),
    actionPlan: result.actionPlan.map(verify).map((i) => ({
      ...i,
      basis: i.evidence?.verified ? i.basis : 'general_guidance',
    })),
    deadlines: result.deadlines.map(verify).map((i) => {
      const established =
        i.established &&
        !!i.evidence?.verified &&
        !!i.dateText &&
        sourceQuote(i.evidence.quote, i.dateText) !== undefined &&
        /\b(?:within|by|before|no later than|deadline|due|until)\b/i.test(
          i.evidence.quote,
        );
      return {
        ...i,
        established,
        dateText: established ? i.dateText : undefined,
        description: established
          ? i.description
          : 'No document-grounded deadline confirmed. Check the original notice.',
      };
    }),
  };
}
