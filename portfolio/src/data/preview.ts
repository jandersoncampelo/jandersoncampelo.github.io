// Synthetic-only fixture data, never sourced from the private Vault.
// An explicit preview flag is required to display it; normal builds are empty.
export const previewEnabled = import.meta.env.PUBLIC_PORTFOLIO_FIXTURES === 'true';
export const projects = previewEnabled ? [
  { kind: 'Professional case study · Sample', title: 'Example: legacy modernization', description: 'Illustrative layout for a case study about architecture and engineering decisions.', tags: ['Architecture', 'Integration'], status: 'Fixture only' },
  { kind: 'Independent project · Sample', title: 'Example: cloud automation', description: 'Illustrative layout for an independent engineering project.', tags: ['Cloud', 'Automation'], status: 'Fixture only' },
] : [];
export const articles = previewEnabled ? [
  { kind: 'Case study · Sample', title: 'Example: evaluating architectural trade-offs', description: 'Illustrative editorial entry. This is not a published article.' },
  { kind: 'Deep dive · Sample', title: 'Example: designing reproducible workflows', description: 'Illustrative editorial entry. This is not a published article.' },
] : [];
