export default function StatCard({ icon: Icon, label, value, unit, hint, tone = 'green' }) {
  return (
    <div className={`stat-card ${tone}`}>
      <div className="stat-icon">
        <Icon size={23} />
      </div>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">
          {value}
          {unit ? <small> {unit}</small> : null}
        </div>
        {hint ? <div className="stat-hint">{hint}</div> : null}
      </div>
    </div>
  );
}
