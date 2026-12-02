const STATUS_CLASS_MAP = {
  active: "badge-danger",
  critical: "badge-danger",
  high: "badge-danger",
  dispatched: "badge-warning",
  acknowledged: "badge-warning",
  pending: "badge-warning",
  under_review: "badge-warning",
  medium: "badge-warning",
  resolved: "badge-success",
  low: "badge-success",
  false_alarm: "badge-neutral",
  dismissed: "badge-neutral",
};

export default function StatusBadge({ value }) {
  const normalized = (value || "").toLowerCase();
  const badgeClass = STATUS_CLASS_MAP[normalized] || "badge-rose";
  return (
    <span className={`badge ${badgeClass}`}>
      {String(value || "").replaceAll("_", " ")}
    </span>
  );
}