const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 };

// AI jo bhi shabd likhe, use hamari 4 categories mein se ek mein badalte hain
const CATEGORY_KEYWORDS = [
  ["security", /secur|privacy|private|leak|expos|inject|auth|vulnerab|secret|token|password|xss|csrf|sensitive|encrypt/],
  ["performance", /perform|speed|slow|efficien|memory|latency|scal|optimi|complexity|cache|bottleneck/],
  ["bug", /bug|error|crash|logic|correct|fault|defect|exception|null|undefined|race|broken|fail/],
];

const normalizeCategory = (value) => {
  const text = String(value || "").toLowerCase();
  if (["bug", "security", "performance", "style"].includes(text)) return text;
  const match = CATEGORY_KEYWORDS.find(([, pattern]) => pattern.test(text));
  return match ? match[0] : "style"; // samajh na aaye to sabse halki category
};

const normalizeSeverity = (value) => {
  const text = String(value || "").toLowerCase();
  if (/high|critical|severe|blocker|major|urgent/.test(text)) return "high";
  if (/medium|moderate|warning|normal/.test(text)) return "medium";
  return "low";
};

/**
 * its modify and clean ai response
 */
const normalizeAnalysis = (raw, code) => {
  const totalLines = code.split("\n").length;

  // Agar AI ne galti se "12| " jaise prefix code mein copy kar diye, to hata do
  let improvedCode = String(raw.improvedCode || "");
  const codeLines = improvedCode.split("\n").filter((l) => l.trim() !== "");
  if (codeLines.length > 0 && codeLines.every((l) => /^\d+\| ?/.test(l))) {
    improvedCode = improvedCode.replace(/^\d+\| ?/gm, "");
  }

  const issues = (raw.issues || [])
    .map((issue) => {
      const line = Number.isFinite(issue.line) ? Math.round(issue.line) : null;
      return {
        ...issue,
        category: normalizeCategory(issue.category),
        severity: normalizeSeverity(issue.severity),
        // Galat line number (file se bahar) ko null kar do, warna editor mein highlight toot'ega
        line: line !== null && line >= 1 && line <= totalLines ? line : null,
      };
    })
    .sort(
      (a, b) =>
        SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
        (a.line ?? Infinity) - (b.line ?? Infinity)
    );

  return {
    score: Math.min(100, Math.max(0, Math.round(raw.score))),
    summary: raw.summary,
    strengths: raw.strengths || [],
    issues,
    improvedCode,
    verdict: raw.verdict,
  };
};

const formatIssue = (issue) =>
  `- **[${issue.severity.toUpperCase()}] ${issue.title}**${issue.line ? ` (line ${issue.line})` : ""}: ${issue.description}\n  - Fix: ${issue.suggestion}`;

const section = (title, items) =>
  `# ${title}\n${items.length ? items.join("\n") : "None found."}`;

/**
 * Structured JSON ko Markdown mein badalta hai.
 * Isse History, Saved Reviews, Copy aur Download pehle jaise hi kaam karte hain,
 * kyunki wo sab Markdown text hi expect karte hain.
 */
const analysisToMarkdown = (analysis, language) => {
  const byCategory = (category) =>
    analysis.issues.filter((i) => i.category === category).map(formatIssue);

  // Code ke andar ``` ho to bahar wali fence lambi rakhni padti hai
  const fence = analysis.improvedCode.includes("```") ? "````" : "```";

  return [
    `# Overall Score (0-100)\n**${analysis.score}/100**. ${analysis.summary}`,
    section("Strengths", analysis.strengths.map((s) => `- ${s}`)),
    section("Bugs", byCategory("bug")),
    section("Performance Improvements", byCategory("performance")),
    section("Security Issues", byCategory("security")),
    section("Best Practices", byCategory("style")),
    `# Refactored Code\n${fence}${language}\n${analysis.improvedCode}\n${fence}`,
    `# Final Verdict\n${analysis.verdict}`,
  ].join("\n\n");
};

module.exports = { normalizeAnalysis, analysisToMarkdown };