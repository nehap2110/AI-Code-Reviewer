const SEVERITY = {
  high: { label: "High", color: "var(--accent-bug)" },
  medium: { label: "Medium", color: "var(--accent-security)" },
  low: { label: "Low", color: "var(--accent-performance)" },
};

const CATEGORY_LABEL = {
  bug: "Bug",
  security: "Security",
  performance: "Performance",
  style: "Style",
};

const scoreColor = (score) => {
  if (score >= 80) return "var(--accent-success)";
  if (score >= 50) return "var(--accent-security)";
  return "var(--accent-bug)";
};

// Gol "meter" jo score ke hisaab se bharta hai
function ScoreRing({ score }) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <svg width="96" height="96" viewBox="0 0 96 96" className="shrink-0">
      <circle cx="48" cy="48" r={radius} fill="none" stroke="var(--border)" strokeWidth="8" />
      <circle
        cx="48"
        cy="48"
        r={radius}
        fill="none"
        stroke={scoreColor(score)}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform="rotate(-90 48 48)"
      />
      <text x="48" y="55" textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--text)">
        {score}
      </text>
    </svg>
  );
}

function SectionTitle({ children, color }) {
  return (
    <h2
      className="text-base font-display font-bold uppercase tracking-wide mt-6 mb-3 pl-3 border-l-[3px]"
      style={{ borderColor: color, color }}
    >
      {children}
    </h2>
  );
}

function IssueCard({ issue, onIssueClick }) {
  const severity = SEVERITY[issue.severity] || SEVERITY.low;

  return (
    <div
      className="bg-[var(--bg)] border border-[var(--border)] rounded-lg p-4 border-l-[3px]"
      style={{ borderLeftColor: severity.color }}
    >
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span
          className="text-xs font-semibold px-2 py-0.5 rounded text-white"
          style={{ background: severity.color }}
        >
          {severity.label}
        </span>
        <span className="text-xs text-[var(--text-muted)]">
          {CATEGORY_LABEL[issue.category] || issue.category}
        </span>
        {issue.line && (
          <button
            onClick={() => onIssueClick?.(issue.line)}
            className="ml-auto text-xs font-mono bg-[var(--brand-soft)] text-[var(--brand)] px-2 py-0.5 rounded hover:opacity-80 transition"
            title="Editor mein is line par jao"
          >
            Line {issue.line}
          </button>
        )}
      </div>
      <p className="font-semibold mb-1">{issue.title}</p>
      <p className="text-sm text-[var(--text-muted)]">{issue.description}</p>
      <p className="text-sm mt-2">
        <span className="font-semibold text-[var(--accent-success)]">Fix: </span>
        {issue.suggestion}
      </p>
    </div>
  );
}

function AnalysisView({ analysis, onIssueClick }) {
  const counts = { high: 0, medium: 0, low: 0 };
  analysis.issues.forEach((issue) => {
    if (counts[issue.severity] !== undefined) counts[issue.severity] += 1;
  });

  return (
    <div>
      {/* Score + summary */}
      <div className="flex items-center gap-5">
        <ScoreRing score={analysis.score} />
        <div>
          <p className="text-sm">{analysis.summary}</p>
          <div className="flex flex-wrap gap-2 mt-3">
            {Object.entries(SEVERITY).map(([key, { label, color }]) => (
              <span
                key={key}
                className="text-xs font-medium px-2.5 py-1 rounded-full border"
                style={{ borderColor: color, color }}
              >
                {counts[key]} {label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Strengths */}
      {analysis.strengths.length > 0 && (
        <>
          <SectionTitle color="var(--accent-success)">Strengths</SectionTitle>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            {analysis.strengths.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </>
      )}

      {/* Issues */}
      <SectionTitle color="var(--accent-bug)">Issues ({analysis.issues.length})</SectionTitle>
      {analysis.issues.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">No issues found. Nice work!</p>
      ) : (
        <div className="space-y-3">
          {analysis.issues.map((issue, index) => (
            <IssueCard key={index} issue={issue} onIssueClick={onIssueClick} />
          ))}
        </div>
      )}

      {/* Improved code */}
      <SectionTitle color="var(--accent-practice)">Refactored Code</SectionTitle>
      <pre className="bg-[var(--bg)] border border-[var(--border)] rounded-lg p-4 overflow-x-auto">
        <code className="font-mono text-sm">{analysis.improvedCode}</code>
      </pre>

      {/* Verdict */}
      <SectionTitle color="var(--accent-success)">Final Verdict</SectionTitle>
      <p className="text-sm">{analysis.verdict}</p>
    </div>
  );
}

export default AnalysisView;