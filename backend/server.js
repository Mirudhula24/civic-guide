const express = require("express");
const cors = require("cors");
require("dotenv").config();
const schemes = require("./data/schemes.json");
const { detectIntent } = require("./intentRouter");
const { franc } = require("franc-min");
const { GoogleGenAI } = require("@google/genai");
const { semanticSearch } = require("./retrieval");
const {
  BedrockAgentRuntimeClient,
  RetrieveCommand
} = require("@aws-sdk/client-bedrock-agent-runtime");
const { S3Client, GetObjectCommand } = require("@aws-sdk/client-s3");




const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Backend running successfully");
});

const gemini = new GoogleGenAI({
  apiKey: process.env.GOOGLE_API_KEY,
});

const kbClient = new BedrockAgentRuntimeClient({
  region: "ap-south-1"
});

const s3Client = new S3Client({
  region: "ap-south-1",
});

const KNOWLEDGE_BASE_ID = "3ODTJALWUL";
const GEMINI_MODEL = "gemini-3.5-flash-lite";
const SCHEMES_BUCKET = "civic-bridge-schemes-122992137354-ap-south-1-an";
const SCHEMES_OBJECT_KEY = "schemes.json";

const ISO6393_TO_6391 = {
  eng: "en",
  hin: "hi",
  tam: "ta",
  tel: "te",
  mal: "ml",
  kan: "kn",
  ben: "bn",
  mar: "mr",
  guj: "gu",
  pan: "pa",
  urd: "ur",
};

function findRelevantScheme(query) {
  const text = query.toLowerCase();

  for (const scheme of schemes) {

    // check scheme name
    if (text.includes(scheme.name.toLowerCase())) {
      return scheme;
    }

    // check keywords
    for (const keyword of scheme.keywords) {
      if (text.includes(keyword.toLowerCase())) {
        return scheme;
      }
    }
  }

  return null;
}
function checkEligibility(user, scheme) {

  if (scheme.income && user.income > scheme.income) {
    return false;
  }

  if (scheme.age) {
    if (user.age < scheme.age.min || user.age > scheme.age.max) {
      return false;
    }
  }

  return true;
}

function buildSystemPrompt(intent) {
  const base = `
You are Civic Bridge, an AI assistant that helps Indian citizens understand government schemes.

Rules:
- Answer using ONLY the provided reference documents.
- Do not invent scheme names, benefits, eligibility rules, amounts, deadlines, or application steps.
- If the documents do not contain enough information to answer, clearly say that the available documents do not contain that information.
- Use simple language suitable for non-technical users.
- Prefer clean bullet points or short numbered lists when helpful.
- Avoid escape characters like \\n in the output.
`.trim();

  if (intent === "scheme") {
    return `${base}

Focus on explaining government schemes clearly for Indian citizens.`;
  }

  return `${base}

Respond clearly and helpfully while staying grounded in the reference documents.`;
}

async function fetchSchemesCatalogue() {
  const response = await s3Client.send(
    new GetObjectCommand({
      Bucket: SCHEMES_BUCKET,
      Key: SCHEMES_OBJECT_KEY,
    })
  );

  if (!response.Body) {
    throw Object.assign(new Error("S3 object body was empty"), {
      code: "EmptyObjectBody",
    });
  }

  const raw = await response.Body.transformToString();
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (parseError) {
    throw Object.assign(
      new Error("schemes.json is not valid JSON"),
      { code: "InvalidSchemesJson", cause: parseError }
    );
  }

  if (!Array.isArray(parsed)) {
    throw Object.assign(
      new Error("schemes.json must contain a JSON array"),
      { code: "InvalidSchemesShape" }
    );
  }

  return parsed;
}

async function retrieveDocumentChunks(prompt) {
  const retrieveResponse = await kbClient.send(
    new RetrieveCommand({
      knowledgeBaseId: KNOWLEDGE_BASE_ID,
      retrievalQuery: {
        text: prompt,
      },
      retrievalConfiguration: {
        managedSearchConfiguration: {
          numberOfResults: 5,
        },
      },
    })
  );

  const results = retrieveResponse.retrievalResults || [];
  return results
    .map((result) => result.content?.text)
    .filter((text) => typeof text === "string" && text.trim().length > 0)
    .map((text) => text.trim());
}

async function generateReplyFromChunks(prompt, chunks, intent) {
  if (chunks.length === 0) {
    return "I could not find relevant information about this in the available government scheme documents. Please try rephrasing your question or ask about a specific scheme.";
  }

  if (!process.env.GOOGLE_API_KEY) {
    throw new Error("GOOGLE_API_KEY is not configured");
  }

  const contextBlock = chunks
    .map((chunk, index) => `[Document ${index + 1}]\n${chunk}`)
    .join("\n\n");

  const userContent = `User question:
${prompt}

Reference documents:
${contextBlock}`;

  const response = await gemini.models.generateContent({
    model: GEMINI_MODEL,
    contents: userContent,
    config: {
      systemInstruction: buildSystemPrompt(intent),
      maxOutputTokens: 1024,
    },
  });

  const reply = typeof response.text === "string" ? response.text.trim() : "";

  if (!reply) {
    throw new Error("Model returned an empty response");
  }

  return reply;
}

app.get("/schemes", async (req, res) => {
  try {
    const catalogue = await fetchSchemesCatalogue();
    res.json(catalogue);
  } catch (error) {
    console.error("GET /schemes failed:", error);

    const code = error.name || error.code || "";
    const message = typeof error.message === "string" ? error.message : "Failed to load schemes";

    if (
      code === "NoSuchKey" ||
      code === "NotFound" ||
      code === "NoSuchBucket" ||
      error.$metadata?.httpStatusCode === 404
    ) {
      return res.status(404).json({
        error: "Scheme catalogue not found in S3",
        details: `s3://${SCHEMES_BUCKET}/${SCHEMES_OBJECT_KEY}`,
      });
    }

    if (
      code === "AccessDenied" ||
      code === "AccessDeniedException" ||
      code === "CredentialsProviderError" ||
      code === "UnrecognizedClientException" ||
      code === "InvalidAccessKeyId" ||
      code === "SignatureDoesNotMatch"
    ) {
      return res.status(503).json({
        error: "Unable to read scheme catalogue due to AWS credentials or permissions",
        details: message,
      });
    }

    if (
      code === "InvalidSchemesJson" ||
      code === "InvalidSchemesShape" ||
      code === "EmptyObjectBody"
    ) {
      return res.status(502).json({
        error: "Scheme catalogue in S3 is invalid",
        details: message,
      });
    }

    res.status(500).json({
      error: "Failed to load schemes from S3",
      details: message,
    });
  }
});

app.post("/detect-language", async (req, res) => {
  try {
    const { text } = req.body ?? {};

    if (typeof text !== "string" || text.trim().length === 0) {
      return res.status(400).json({ error: "text is required and must be a non-empty string" });
    }

    const iso6393 = franc(text);
    const language = ISO6393_TO_6391[iso6393] || "en";

    res.json({ language });
  } catch (error) {
    console.error("Language detection failed:", error);
    res.status(500).json({ error: "Language detection failed" });
  }
});
app.post("/ask-ai", async (req, res) => {
  try {
    const { prompt, userProfile } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }
    const intent = detectIntent(prompt);

    let filteredSchemes = schemes;

    if (intent === "scheme") {
      filteredSchemes = schemes.filter(
        s => s.category === "education"
      );
    }
    //const schemesFound = semanticSearch(prompt, filteredSchemes);

    const chunks = await retrieveDocumentChunks(prompt);
    const reply = await generateReplyFromChunks(prompt, chunks, intent);

    res.json({
      intent,
      reply
    });

  } catch (error) {
    console.error("ASK-AI ERROR:", error);
    res.status(500).json({ error: error.message });
  }
});
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log("Server running");
});
