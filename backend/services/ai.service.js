const { StringOutputParser } = require("@langchain/core/output_parsers");
const { getModel } = require("./providers");
const { getPromptTemplate, ACTIONS, ANALYSIS_TEMPLATE, withLineNumbers } = require("./prompts");
const { AnalysisSchema } = require("./schemas");
const { normalizeAnalysis } = require("../utils/analysisFormatter");

const outputParser = new StringOutputParser();

// Chain banane ka kaam ek jagah, taaki reviewCode aur streamReview dono use kar sakein
const buildChain = (action) => {
  const { model, name } = getModel();
  const chain = getPromptTemplate(action).pipe(model).pipe(outputParser);
  return { chain, name };
};

// Poora jawab ek saath (purana tareeka, abhi bhi kaam karta hai)
const reviewCode = async ({ code, language, action }) => {
  const { chain, name } = buildChain(action);

  try {
    return await chain.invoke({ code, language: language || "javascript" });
  } catch (error) {
    throw new Error(`${name} API Error: ${error.message}`);
  }
};

// Jawab tukdon (chunks) mein: ek "async iterable" return karta hai
// `signal` se bahar se streaming rok sakte hain (Stop button ke liye)
const streamReview = async ({ code, language, action, signal }) => {
  const { chain } = buildChain(action);

  return chain.stream(
    { code, language: language || "javascript" },
    { signal }
  );
};

// Structured review: AI se seedha JSON object (score, issues, line numbers...)
const MAX_ATTEMPTS = 2;

const analyzeCode = async ({ code, language }) => {
  const { model, name } = getModel();

  // withStructuredOutput: AI ko AnalysisSchema ke shape mein jawab dene par majboor karta hai,
  // aur jawab ko zod se check karke ready JavaScript object deta hai.
  const structuredModel = model.withStructuredOutput(AnalysisSchema, { name: "code_review" });
  const chain = ANALYSIS_TEMPLATE.pipe(structuredModel);

  let lastError;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const raw = await chain.invoke({
        language: language || "javascript",
        numberedCode: withLineNumbers(code),
      });
      return normalizeAnalysis(raw, code);
    } catch (error) {
      // AI kabhi-kabhi galat shape ka JSON deta hai, ek baar dobara koshish karte hain
      lastError = error;
    }
  }

  throw new Error(`${name} structured output failed: ${lastError.message}`);
};

module.exports = { reviewCode, streamReview, analyzeCode, ACTIONS };