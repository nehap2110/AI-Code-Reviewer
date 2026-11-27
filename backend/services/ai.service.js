const { StringOutputParser } = require("@langchain/core/output_parsers");
const { getModel } = require("./providers");
const { getPromptTemplate, ACTIONS } = require("./prompts");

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

module.exports = { reviewCode, streamReview, ACTIONS };