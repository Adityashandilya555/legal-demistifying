import { GoogleGenerativeAI } from "@google/generative-ai";
import "dotenv/config";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const getGeminiAPIResponse = async (message, isLegalMode = false) => {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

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

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        
        if (!text || text.trim().length === 0) {
            return "I apologize, but I couldn't generate a response. Please try again.";
        }
        
        return text.trim();
    } catch (err) {
        console.log("Gemini API Error:", err);
        return "I'm sorry, I'm having trouble connecting to the AI service. Please try again later.";
    }
};

export default getGeminiAPIResponse;