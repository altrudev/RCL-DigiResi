// Adapter contract: handbook material remains cited source material, not executable authority.
export function importHandbookReference(entry) {
  if (!entry?.sourceUrl) throw new Error('sourceUrl required');
  return {
    schemaVersion: 'rcl-source-ref-0.1',
    sourceType: 'digiresi-handbook',
    title: entry.title ?? null,
    sourceUrl: entry.sourceUrl,
    sourceRevision: entry.sourceRevision ?? null,
    importedAt: entry.importedAt ?? null,
    authority: { kind: 'reference-only', canModifyLedgerPolicy: false }
  };
}
