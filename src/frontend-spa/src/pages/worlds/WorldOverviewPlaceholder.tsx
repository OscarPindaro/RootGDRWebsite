// Temporary landing for /worlds/{id}: the real overview page arrives with the
// overview-aggregate slice (react-migration-gap-analysis #1).
export function WorldOverviewPlaceholder() {
  return (
    <main>
      <p className="eyebrow">Mondo in arrivo</p>
      <p className="lede">La panoramica di questo mondo arriva con la sua area.</p>
    </main>
  );
}
