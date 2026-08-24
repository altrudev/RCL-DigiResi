// Adapter contract: imported scanner output is evidence only. It never creates a drill verdict.
export function importWebResilienceObservation(record) {
  if (!record || typeof record !== 'object') throw new Error('record required');
  return {
    schemaVersion: 'rcl-observation-0.1',
    sourceType: 'web-resilience-test',
    observedAt: record.observedAt ?? null,
    subject: record.url ?? record.subject ?? 'unknown',
    observations: {
      foreignDependencyObserved: record.foreignDependencyObserved ?? null,
      cloudDependencyObserved: record.cloudDependencyObserved ?? null,
      notes: record.notes ?? null
    },
    authority: { kind: 'evidence-only', canAssertCapabilityState: false }
  };
}
