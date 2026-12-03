const { StringOutputParser } = require("@langchain/core/output_parsers");
const { HumanMessage, AIMessage } = require("@langchain/core/messages");
const { getModel } = require("./providers");
const {
  getPromptTemplate,
  ACTIONS,
  ANALYSIS_TEMPLATE,
  withLineNumbers,
  CHAT_TEMPLATE,
} = require("./prompts");
const { AnalysisSchema } = require("./schemas");
const { normalizeAnalysis } = require("../utils/analysisFormatter");

const outputParser = new StringOutputParser();

// Chain banane ka kaam ek jagah, taaki reviewCode aur streamReview dono use kar sakein
const buildChain = (action) => {
  const { model, name } = getModel();
  const chain = getPromptTemplate(action).pipe(model).pipe(outputParser);
  return { chain, name };
};

// old technique still in use
const reviewCode = async ({ code, language, action }) => {
  const { chain, name } = buildChain(action);

  try {
    return await chain.invoke({ code, language: language || "javascript" });
  } catch (error) {
    throw new Error(`${name} API Error: ${error.message}`);
  }
};

// model provide answer in chunks
// can stop review 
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

  // withStructuredOutput : ai provide answer in proper schema check using zod
  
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
      // try again if ai give wrong structure answer
      lastError = error;
    }
  }

  throw new Error(`${name} structured output failed: ${lastError.message}`);
};

// change the role and content into object
const toLangChainMessages = (messages) =>
  messages.map((m) => (m.role === "user" ? new HumanMessage(m.content) : new AIMessage(m.content)));

// Multi-turn chat (streaming)
const streamChat = async ({ code, language, review, messages, signal }) => {
  const { model } = getModel();
  const chain = CHAT_TEMPLATE.pipe(model).pipe(outputParser);

  const history = messages.slice(0, -1);
  const question = messages[messages.length - 1].content;

  return chain.stream(
    {
      language: language || "javascript",
      code,
      review: review || "(No review has been run yet.)",
      history: toLangChainMessages(history),
      question,
    },
    { signal }
  );
};

module.exports = { reviewCode, streamReview, analyzeCode, streamChat, ACTIONS };