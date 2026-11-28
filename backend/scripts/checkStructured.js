require("dotenv").config();
const { analyzeCode } = require("../services/ai.service");

(async () => {
  const provider = (process.env.AI_PROVIDER || "groq").toLowerCase();
  const code = "function add(a, b) {\n  return a - b;\n}";

  try {
    console.log(`Structured output test, provider: ${provider}`);
    const analysis = await analyzeCode({ code, language: "javascript" });
    console.log("✅ Score:", analysis.score);
    console.log("✅ Issues:");
    analysis.issues.forEach((i) => console.log(`   [${i.severity}] line ${i.line}: ${i.title}`));
  } catch (error) {
    console.error("❌ Structured output failed:", error.message);
    process.exit(1);
  }
})();