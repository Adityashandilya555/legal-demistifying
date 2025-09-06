import mongoose from "mongoose";

const MessageSchema = new mongoose.Schema({
    role: {
        type: String,
        enum: ["user", "assistant"],
        required: true
    },
    content: {
        type: String,
        required: true
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
});

const ThreadSchema = new mongoose.Schema({
    threadId: {
        type: String,
        required: true,
        unique: true
    },
    title: {
        type: String,
        default: "New Chat"
    },
    messages: [MessageSchema],
    isActive: {
        type: Boolean,
        default: false
    },
    // Document analysis workflow fields
    analysisData: {
        type: mongoose.Schema.Types.Mixed, // JSON data for document analysis
        default: null
    },
    questions: {
        type: [mongoose.Schema.Types.Mixed], // Array of question objects
        default: []
    },
    userAnswers: {
        type: [mongoose.Schema.Types.Mixed], // Array of user answers
        default: []
    },
    riskAssessment: {
        type: mongoose.Schema.Types.Mixed, // Final risk assessment data
        default: null
    },
    workflowStep: {
        type: String,
        enum: ["upload", "summary", "questions", "answers", "risk", "complete"],
        default: "upload"
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

export default mongoose.model("Thread", ThreadSchema);