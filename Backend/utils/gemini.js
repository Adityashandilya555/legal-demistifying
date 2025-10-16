import { GoogleGenerativeAI } from "@google/generative-ai";
import { VertexAI } from "@google-cloud/vertexai";
import "dotenv/config";
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Determine which authentication method to use
let useServiceAccount = false;
let genAI = null;
let vertexAI = null;

// Try to load service account first
try {
    const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS ||
                               join(__dirname, '..', 'service-account-key.json');
    const serviceAccountKey = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));

    // Initialize Vertex AI with service account
    vertexAI = new VertexAI({
        project: serviceAccountKey.project_id,
        location: process.env.VERTEX_AI_LOCATION || 'us-central1',
        googleAuthOptions: {
            credentials: serviceAccountKey
        }
    });

    useServiceAccount = true;
    console.log("✓ Using Vertex AI with Service Account authentication");
    console.log("✓ Project:", serviceAccountKey.project_id);
} catch (error) {
    // Fall back to API key
    if (process.env.GEMINI_API_KEY) {
        genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        console.log("✓ Using Google Generative AI with API Key");
        console.log("✓ API Key loaded:", process.env.GEMINI_API_KEY.substring(0, 10) + "...");
    } else {
        console.error("ERROR: No authentication method available!");
        console.error("Please provide either:");
        console.error("1. Service account key at Backend/service-account-key.json, OR");
        console.error("2. GEMINI_API_KEY in .env file");
    }
}

const getGeminiAPIResponse = async (message, isLegalMode = false) => {
    try {
        let prompt = message;

        // Enhanced prompt for legal mode
        if (isLegalMode) {
            prompt = `
You are a professional legal AI assistant. The user asked: "${message}"

Please provide a comprehensive legal response that:
1. Answers their question clearly and professionally
2. Includes relevant legal concepts, definitions, and explanations
3. References applicable laws, cases, regulations, or legal principles when relevant
4. Provides practical context and examples where helpful
5. Uses clear, understandable language while maintaining legal accuracy
6. Always includes this disclaimer at the end: "⚖️ **Legal Disclaimer:** This is general legal information, not legal advice. Consult a licensed attorney for specific legal matters."

Format your response in clear sections with proper headings and bullet points where appropriate.

User Question: ${message}
            `;
        }

        let text;

        if (useServiceAccount && vertexAI) {
            // Use Vertex AI with service account
            const generativeModel = vertexAI.getGenerativeModel({
                model: 'gemini-2.0-flash-001',
                generationConfig: {
                    maxOutputTokens: 8192,
                    temperature: 0.7,
                    topP: 0.8,
                }
            });

            const result = await generativeModel.generateContent(prompt);
            const response = result.response;
            text = response.candidates[0].content.parts[0].text;
        } else if (genAI) {
            // Use Google Generative AI with API key
            const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-001" });
            const result = await model.generateContent(prompt);
            const response = await result.response;
            text = response.text();
        } else {
            throw new Error("No authentication method configured");
        }

        if (!text || text.trim().length === 0) {
            return "I apologize, but I couldn't generate a response. Please try again.";
        }

        return text.trim();
    } catch (err) {
        console.error("Gemini API Error:", err);

        // Provide more specific error messages
        if (err.message?.includes('quota')) {
            return "I'm sorry, the API quota has been exceeded. Please try again later or check your Google Cloud billing.";
        } else if (err.message?.includes('authentication')) {
            return "I'm sorry, there's an authentication issue. Please check your API credentials.";
        }

        return "I'm sorry, I'm having trouble connecting to the AI service. Please try again later.";
    }
};

export default getGeminiAPIResponse;
