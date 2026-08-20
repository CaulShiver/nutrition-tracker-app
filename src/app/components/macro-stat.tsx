export function MacroStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl border border-line bg-card p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="serif text-3xl mt-1">{value}</p>
    </div>
  );
}
