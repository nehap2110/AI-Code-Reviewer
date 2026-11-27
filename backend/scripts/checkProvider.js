require("dotenv").config();
const { getModel } = require("../services/providers");

(async () => {
  const providerName = (process.env.AI_PROVIDER || "groq").toLowerCase();

  try {
    console.log(`Checking provider: ${providerName}`);
    const { model } = getModel();
    const result = await model.invoke("Reply with exactly: OK");
    console.log("✅ Provider responded:", result.content);
  } catch (error) {
    console.error("❌ Provider check failed:", error.message);
    process.exit(1);
  }
})();