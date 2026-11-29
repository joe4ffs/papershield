// Included only when Vite's mode is explicitly "test". Never a production fallback.
import denial from '../test/insurance-denial.truth.json';
import bill from '../test/medical-bill.truth.json';
import rental from '../test/rental-notice.truth.json';
export async function mockLocal(prompt: string) {
  if (prompt.includes('You classify paperwork'))
    return {
      text: JSON.stringify({
        kind: prompt.includes('Tenant:')
          ? 'rental_notice'
          : 'us_healthcare_billing',
      }),
      source: 'ON_DEVICE' as const,
    };
  if (prompt.includes('Find personal'))
    return {
      text: JSON.stringify({
        entities: [...denial, ...bill, ...rental]
          .filter((v) => prompt.includes(v.value))
          .map((v) => ({ text: v.value, type: v.type })),
      }),
      source: 'ON_DEVICE' as const,
    };
  return {
    text: JSON.stringify(mockAnalysis(prompt)),
    source: 'ON_DEVICE' as const,
  };
}
export function mockAnalysis(text: string) {
  const quote =
    text.match(/The claim was denied[^\n.]*\./)?.[0] ??
    text.match(/The claim was denied[^\n]*/)?.[0] ??
    'SYNTHETIC TEST';
  return {
    summary:
      'Test fixture: the document describes a claim determination. This is not a real model response.',
    findings: [
      {
        label: 'Reason stated',
        value: 'Prior authorization',
        evidence: { quote },
      },
    ],
    deadlines: [
      {
        description: 'No deadline verified in this test response.',
        established: false,
      },
    ],
    actionPlan: [
      {
        title: 'Request supporting records',
        detail: 'Ask the sender to clarify the determination.',
        basis: 'general_guidance',
        priority: 1,
      },
    ],
    possibleIssues: [],
    questionsToAsk: ['Which records support the determination?'],
    letter: {
      subject: 'Request for clarification',
      body: 'Dear review team,\n\nPlease clarify the determination for [PERSON_1]. I would appreciate the supporting records.\n\nSincerely,\n[PERSON_1]',
    },
    caveats: ['Automated test fixture.'],
  };
}
export async function mockCloud(prompt: string) {
  const response = await fetch('/__test_ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    }),
  });
  if (!response.ok) throw new Error('TestCloudFailure');
  return {
    text: JSON.stringify(mockAnalysis(prompt)),
    source: 'IN_CLOUD' as const,
  };
}
