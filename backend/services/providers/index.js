const { ChatGroq } = require("@langchain/groq");
const { ChatGoogleGenerativeAI } = require("@langchain/google-genai");

// Har provider ka model banane ka tareeka. Naya provider add karna ho to
// bas yahan ek entry aur jod do.
const MODEL_FACTORIES = {
  groq: () =>
    new ChatGroq({
      apiKey: process.env.GROQ_API_KEY,
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      temperature: 0.2,
      maxTokens: 4096,
    }),

  gemini: () =>
    new ChatGoogleGenerativeAI({
      apiKey: process.env.GEMINI_API_KEY,
      model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
      temperature: 0.2,
      maxOutputTokens: 4096,
    }),
};

let cachedModel = null;
let cachedName = null;

const getModel = () => {
  const name = (process.env.AI_PROVIDER || "groq").toLowerCase();
  const factory = MODEL_FACTORIES[name];

  if (!factory) {
    throw new Error(
      `Unknown AI_PROVIDER "${name}". Supported: ${Object.keys(MODEL_FACTORIES).join(", ")}`
    );
  }

  // Model ek baar banao, baar-baar reuse karo
  if (cachedName !== name) {
    cachedModel = factory();
    cachedName = name;
  }

  return { model: cachedModel, name };
};

module.exports = { getModel, MODEL_FACTORIES };