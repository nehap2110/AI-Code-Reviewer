const { z } = require("zod");

// AI ko batate hain ki uska jawab kis shape mein hona chahiye.
// .describe() AI ke liye instructions ki tarah kaam karta hai.
//
// NOTE: category aur severity ko jaan-bujh kar z.enum nahi, z.string rakha hai.
// Groq jaise providers enum ko server par SAKHTI se check karte hain,
// Isliye AI ko free text likhne dete hain, aur sahi category mein badalne ka kaam
// hamara code (utils/analysisFormatter.js) karta hai.
const IssueSchema = z.object({
  title: z.string().describe("Short title of the problem, max 8 words"),
  severity: z
    .string()
    .describe("How serious the problem is. Use exactly one of: high, medium, low"),
  category: z
    .string()
    .describe(
      "Type of problem. Use exactly one of: bug, security, performance, style. " +
        "Privacy and data-exposure problems count as security. Readability and conventions count as style."
    ),
  line: z
    .number()
    .nullish()
    .describe(
      "Line number (the number before the | in the numbered code) where the problem is. Leave null if it is not about one specific line"
    ),
  description: z.string().describe("What is wrong and why it matters, 1-3 sentences"),
  suggestion: z.string().describe("How to fix it, 1-2 sentences"),
});

const AnalysisSchema = z.object({
  score: z.number().describe("Overall code quality score from 0 to 100"),
  summary: z.string().describe("One or two sentence overall summary"),
  strengths: z.array(z.string()).describe("Things the code does well, short sentences"),
  issues: z.array(IssueSchema).describe("All problems found. Empty array if the code is clean"),
  improvedCode: z
    .string()
    .describe("The full improved version of the code, WITHOUT line number prefixes"),
  verdict: z.string().describe("Final verdict in one sentence"),
});

module.exports = { AnalysisSchema, IssueSchema };