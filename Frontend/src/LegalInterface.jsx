import "./Chat.css";
import "./components/LegalAssistant.css";
import React, { useState, useContext, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import VoiceWaveVisualizer from "./components/VoiceAgent/VoiceWaveVisualizer";
import useVoiceAgent from "./hooks/useVoiceAgent";
import useConversationManager from "./hooks/useConversationManager";
import DocumentDropzone from './components/DocumentUpload/DocumentDropzone';
import { MyContext } from "./MyContext.jsx";
import "highlight.js/styles/github-dark.css";

function LegalInterface() {
    const { setViewMode } = useContext(MyContext);

    // Mode state: 'assistant' or 'browser'
    const [currentMode, setCurrentMode] = useState('browser');

    // Browser mode state
    const {
        currentConversation,
        allConversations,
        loading,
        switchToConversation,
        createNewConversation,
        sendMessage,
        deleteConversation
    } = useConversationManager();

    const { isSpeaking, speak, stopSpeech } = useVoiceAgent();

    // UI State
    const [prompt, setPrompt] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const [displayedResponse, setDisplayedResponse] = useState(null);
    const [latestReply, setLatestReply] = useState(null);
    const [isStopped, setIsStopped] = useState(false);

    // Assistant mode state
    const [currentStep, setCurrentStep] = useState('upload');
    const [threadId, setThreadId] = useState(null);
    const [uploadedFile, setUploadedFile] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [documentAnalysis, setDocumentAnalysis] = useState(null);
    const [fullAnalysisText, setFullAnalysisText] = useState('');
    const [questions, setQuestions] = useState([]);
    const [userAnswers, setUserAnswers] = useState([]);
    const [riskAssessment, setRiskAssessment] = useState(null);
    const [fullRiskText, setFullRiskText] = useState('');
    const [assistantMessages, setAssistantMessages] = useState([]);
    const [assistantChatLoading, setAssistantChatLoading] = useState(false);

    // Handle context from assistant mode
    const [assistantContext, setAssistantContext] = useState(null);

    React.useEffect(() => {
        const contextData = sessionStorage.getItem('legalChatContext');
        if (contextData) {
            try {
                const parsedContext = JSON.parse(contextData);
                setAssistantContext(parsedContext);

                if (parsedContext.documentType) {
                    createNewConversation();
                    const contextPrompt = `I've analyzed a ${parsedContext.documentType} document and completed a risk assessment. Here's my analysis summary:

**Document Type:** ${parsedContext.documentType}
**Summary:** ${parsedContext.documentSummary || 'Analysis completed'}
${parsedContext.riskAssessment ? `**Risk Level:** ${parsedContext.riskAssessment.overallRiskLevel} with score ${parsedContext.riskAssessment.riskScore}/100` : ''}

Can you help me understand this analysis better and answer follow-up questions?`;

                    setPrompt(contextPrompt);
                    setCurrentMode('browser');
                }

                sessionStorage.removeItem('legalChatContext');
            } catch (error) {
                console.error('Error parsing assistant context:', error);
            }
        }
    }, []);

    // ===== Browser Mode Functions =====
    const handleSendMessage = async () => {
        if (!prompt.trim() || loading) return;

        const message = prompt.trim();
        setPrompt("");
        setIsTyping(true);
        setIsStopped(false);

        const reply = await sendMessage(message);

        if (reply) {
            animateResponse(reply);
        }

        setIsTyping(false);
    };

    const animateResponse = (reply) => {
        setDisplayedResponse(null);
        const words = reply.split(" ");
        let index = 0;

        const interval = setInterval(() => {
            if (isStopped) {
                clearInterval(interval);
                return;
            }

            const currentText = words.slice(0, index + 1).join(" ");
            setLatestReply(currentText);
            setDisplayedResponse(currentText);

            index++;
            if (index >= words.length) {
                clearInterval(interval);
                setDisplayedResponse(reply);
                if (!isStopped) {
                    speak(reply);
                }
            }
        }, 40);
    };

    const handleReadAloud = useCallback((content) => {
        if (isSpeaking) {
            stopSpeech();
        } else {
            speak(content);
        }
    }, [isSpeaking, speak, stopSpeech]);

    const handleStopProcessing = () => {
        setIsTyping(false);
        setLatestReply(null);
        setIsStopped(true);
        stopSpeech();
    };

    const startListening = () => {
        setIsStopped(false);
    };

    const getWaveMessage = useCallback(() => {
        if (isTyping) {
            return "Researching legal information...";
        } else if (isSpeaking) {
            return "Reading response aloud...";
        } else {
            return "⚖️ Legal Assistant - Ask me any legal question!";
        }
    }, [isTyping, isSpeaking]);

    // ===== Assistant Mode Functions =====
    const handleAssistantMessage = async () => {
        if (!prompt.trim() || assistantChatLoading || !threadId) return;

        const message = prompt.trim();
        setPrompt("");
        setAssistantChatLoading(true);

        // Add user message to assistant messages
        setAssistantMessages(prev => [...prev, { role: 'user', content: message }]);

        try {
            const response = await fetch('http://localhost:3000/api/chat-document', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    threadId,
                    message
                })
            });

            const data = await response.json();

            if (data.reply) {
                setAssistantMessages(prev => [...prev, { role: 'assistant', content: data.reply }]);
            } else {
                throw new Error(data.error || 'Failed to get response');
            }
        } catch (error) {
            console.error('Assistant chat error:', error);
            setAssistantMessages(prev => [...prev, {
                role: 'assistant',
                content: 'I apologize, but I encountered an error processing your question. Please try again.'
            }]);
        } finally {
            setAssistantChatLoading(false);
        }
    };

    const handleFileUpload = async (file, documentText) => {
        setUploadedFile(file);
        setIsProcessing(true);

        try {
            const newThreadId = `analysis-${Date.now()}`;
            setThreadId(newThreadId);

            const response = await fetch('http://localhost:3000/api/analyze-document', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    documentText,
                    threadId: newThreadId
                })
            });

            const data = await response.json();

            if (data.success) {
                setDocumentAnalysis(data.analysis);
                setFullAnalysisText(data.fullAnalysisText || '');
                setCurrentStep('summary');
            } else {
                throw new Error(data.error || 'Analysis failed');
            }
        } catch (error) {
            console.error('Document analysis error:', error);
            alert('Failed to analyze document: ' + error.message);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleGenerateQuestions = async () => {
        setIsProcessing(true);

        try {
            const response = await fetch('http://localhost:3000/api/generate-questions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ threadId })
            });

            const data = await response.json();

            if (data.success) {
                setQuestions(data.questions);
                setUserAnswers(new Array(data.questions.length).fill(''));
                setCurrentStep('questions');
            } else {
                throw new Error(data.error || 'Question generation failed');
            }
        } catch (error) {
            console.error('Question generation error:', error);
            alert('Failed to generate questions: ' + error.message);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleCalculateRisk = async () => {
        setIsProcessing(true);

        try {
            const response = await fetch('http://localhost:3000/api/calculate-risk', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    threadId,
                    answers: userAnswers
                })
            });

            const data = await response.json();

            if (data.success) {
                setRiskAssessment(data.riskAssessment);
                setFullRiskText(data.fullRiskText || '');
                setCurrentStep('risk');
            } else {
                throw new Error(data.error || 'Risk calculation failed');
            }
        } catch (error) {
            console.error('Risk calculation error:', error);
            alert('Failed to calculate risk: ' + error.message);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleAnswerChange = (index, value) => {
        const newAnswers = [...userAnswers];
        newAnswers[index] = value;
        setUserAnswers(newAnswers);
    };

    const resetWorkflow = () => {
        setCurrentStep('upload');
        setThreadId(null);
        setUploadedFile(null);
        setDocumentAnalysis(null);
        setFullAnalysisText('');
        setQuestions([]);
        setUserAnswers([]);
        setRiskAssessment(null);
        setFullRiskText('');
        setAssistantMessages([]);
    };

    const switchToBrowserMode = () => {
        if (threadId && documentAnalysis) {
            const chatContext = {
                threadId: threadId,
                documentSummary: documentAnalysis.summary,
                documentType: documentAnalysis.documentType,
                riskAssessment: riskAssessment,
                previousAnalysis: fullAnalysisText
            };
            sessionStorage.setItem('legalChatContext', JSON.stringify(chatContext));
        }
        setCurrentMode('browser');
    };

    return (
        <div className="immersive-layout">
            {/* Left Side: Content Area (switches between Assistant and Browser) */}
            <div className="wave-area">
                {currentMode === 'assistant' ? (
                    // Assistant Mode Content
                    <div className="assistant-content-area">
                        {/* Upload Section */}
                        {currentStep === 'upload' && (
                            <div className="upload-section" style={{padding: '3rem 2rem'}}>
                                <div style={{textAlign: 'center', marginBottom: '2rem'}}>
                                    <h1 style={{
                                        fontSize: '2.2rem',
                                        fontWeight: '600',
                                        marginBottom: '1rem',
                                        background: 'linear-gradient(45deg, #daa520, #b8860b)',
                                        WebkitBackgroundClip: 'text',
                                        WebkitTextFillColor: 'transparent',
                                        backgroundClip: 'text'
                                    }}>⚖️ Legal Document Demystifier</h1>
                                    <p style={{color: '#c8cdd2', fontSize: '1rem'}}>
                                        Transform complex legal jargon into clear, understandable guidance
                                    </p>
                                </div>

                                <DocumentDropzone
                                    onFileUpload={handleFileUpload}
                                    isAnalyzing={isProcessing}
                                />

                                <div className="info-cards">
                                    <div className="info-card">
                                        <div className="card-icon">📄</div>
                                        <h3>Upload & Analyze</h3>
                                        <p>AI extracts key clauses and identifies risks in your document</p>
                                    </div>
                                    <div className="info-card">
                                        <div className="card-icon">❓</div>
                                        <h3>Answer Questions</h3>
                                        <p>Tell us about your situation to personalize the risk assessment</p>
                                    </div>
                                    <div className="info-card">
                                        <div className="card-icon">📊</div>
                                        <h3>Get Risk Score</h3>
                                        <p>Receive a personalized financial risk analysis based on your answers</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Analysis Summary */}
                        {currentStep === 'summary' && documentAnalysis && (
                            <div className="summary-section">
                                <div className="section-header">
                                    <h2>📄 Document Analysis Complete</h2>
                                    <p>Review the analysis and proceed to risk assessment questions</p>
                                </div>

                                <div className="analysis-results">
                                    <div className="document-overview">
                                        <h3>Document Type: {documentAnalysis.documentType}</h3>
                                        <p className="summary-text">{documentAnalysis.summary}</p>
                                    </div>

                                    {documentAnalysis.clauses && documentAnalysis.clauses.length > 0 && (
                                        <div className="clauses-section">
                                            <h4>Key Clauses Identified:</h4>
                                            <div className="clauses-grid">
                                                {documentAnalysis.clauses.map((clause) => (
                                                    <div key={clause.clauseId} className={`clause-card risk-${clause.riskLevel?.toLowerCase()}`}>
                                                        <div className="clause-header">
                                                            <h5>{clause.title}</h5>
                                                            <span className={`risk-badge ${clause.riskLevel?.toLowerCase()}`}>
                                                                {clause.riskLevel} RISK
                                                            </span>
                                                        </div>
                                                        <p>{clause.content}</p>
                                                        <small className="risk-reason">{clause.riskReason}</small>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {documentAnalysis.financialTerms && documentAnalysis.financialTerms.length > 0 && (
                                        <div className="financial-terms">
                                            <h4>Financial Obligations:</h4>
                                            <div className="terms-list">
                                                {documentAnalysis.financialTerms.map((term, index) => (
                                                    <div key={index} className="financial-term">
                                                        <strong>{term.type}:</strong> {term.amount} ({term.frequency})
                                                        {term.conditions && <small>{term.conditions}</small>}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="action-buttons">
                                    <button
                                        className="action-btn primary"
                                        onClick={handleGenerateQuestions}
                                        disabled={isProcessing}
                                    >
                                        {isProcessing ? 'Generating Questions...' : 'Continue to Risk Assessment'}
                                    </button>
                                    <button className="action-btn secondary" onClick={resetWorkflow}>
                                        Upload New Document
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Questions Section */}
                        {currentStep === 'questions' && (
                            <div className="questions-section">
                                <div className="section-header">
                                    <h2>❓ Risk Assessment Questions</h2>
                                    <p>Answer these questions to get a personalized financial risk analysis</p>
                                </div>

                                <div className="questions-form">
                                    {questions.map((question, index) => (
                                        <div key={question.id} className="question-card">
                                            <div className="question-header">
                                                <h4>Question {index + 1}</h4>
                                                <span className="question-context">{question.riskContext}</span>
                                            </div>

                                            <p className="question-text">{question.question}</p>

                                            <div className="answer-input">
                                                {question.type === 'multiple_choice' ? (
                                                    <div className="radio-group">
                                                        {question.options?.map((option, optIndex) => (
                                                            <label key={optIndex} className="radio-option">
                                                                <input
                                                                    type="radio"
                                                                    name={`question-${index}`}
                                                                    value={option}
                                                                    checked={userAnswers[index] === option}
                                                                    onChange={(e) => handleAnswerChange(index, e.target.value)}
                                                                />
                                                                <span>{option}</span>
                                                            </label>
                                                        ))}
                                                    </div>
                                                ) : question.type === 'number' ? (
                                                    <input
                                                        type="number"
                                                        placeholder="Enter amount"
                                                        value={userAnswers[index]}
                                                        onChange={(e) => handleAnswerChange(index, e.target.value)}
                                                        className="number-input"
                                                    />
                                                ) : (
                                                    <textarea
                                                        placeholder="Your answer..."
                                                        value={userAnswers[index]}
                                                        onChange={(e) => handleAnswerChange(index, e.target.value)}
                                                        className="text-input"
                                                        rows="3"
                                                    />
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="action-buttons">
                                    <button
                                        className="action-btn primary"
                                        onClick={handleCalculateRisk}
                                        disabled={isProcessing || userAnswers.some(answer => !answer.toString().trim())}
                                    >
                                        {isProcessing ? 'Calculating Risk...' : 'Calculate My Risk'}
                                    </button>
                                    <button
                                        className="action-btn secondary"
                                        onClick={() => setCurrentStep('summary')}
                                    >
                                        Back to Analysis
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Risk Assessment Results */}
                        {currentStep === 'risk' && riskAssessment && (
                            <div className="risk-section">
                                <div className="section-header">
                                    <h2>📊 Your Personalized Risk Assessment</h2>
                                    <div className={`risk-score-badge risk-${riskAssessment.overallRiskLevel?.toLowerCase()}`}>
                                        <span className="risk-level">{riskAssessment.overallRiskLevel} RISK</span>
                                        <span className="risk-score">{riskAssessment.riskScore}/100</span>
                                    </div>
                                </div>

                                {riskAssessment.financialExposure && (
                                    <div className="financial-exposure">
                                        <h3>💰 Financial Exposure</h3>
                                        <div className="exposure-grid">
                                            <div className="exposure-item">
                                                <label>Immediate Outlay:</label>
                                                <span>{riskAssessment.financialExposure.immediateOutlay}</span>
                                            </div>
                                            <div className="exposure-item">
                                                <label>Monthly Commitment:</label>
                                                <span>{riskAssessment.financialExposure.monthlyCommitment}</span>
                                            </div>
                                            <div className="exposure-item">
                                                <label>Potential Max Cost:</label>
                                                <span>{riskAssessment.financialExposure.potentialMaxCost}</span>
                                            </div>
                                            <div className="exposure-item">
                                                <label>Affordability Ratio:</label>
                                                <span>{riskAssessment.financialExposure.affordabilityRatio}</span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {riskAssessment.specificRisks?.length > 0 && (
                                    <div className="specific-risks">
                                        <h3>⚠️ Specific Risks for You</h3>
                                        <div className="risks-list">
                                            {riskAssessment.specificRisks.map((risk, index) => (
                                                <div key={index} className={`risk-item severity-${risk.severity?.toLowerCase()}`}>
                                                    <div className="risk-header">
                                                        <h4>{risk.riskType}</h4>
                                                        <span className={`severity-badge ${risk.severity?.toLowerCase()}`}>
                                                            {risk.severity}
                                                        </span>
                                                    </div>
                                                    <p>{risk.explanation}</p>
                                                    <div className="mitigation">
                                                        <strong>What you can do:</strong> {risk.mitigation}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {riskAssessment.recommendations?.length > 0 && (
                                    <div className="recommendations">
                                        <h3>💡 Recommendations</h3>
                                        <ul>
                                            {riskAssessment.recommendations.map((rec, index) => (
                                                <li key={index}>{rec}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {riskAssessment.redFlags?.length > 0 && (
                                    <div className="red-flags">
                                        <h3>🚩 Red Flags</h3>
                                        <ul>
                                            {riskAssessment.redFlags.map((flag, index) => (
                                                <li key={index}>{flag}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                <div className="bottom-line">
                                    <h3>🎯 Bottom Line</h3>
                                    <p className="conclusion">{riskAssessment.bottomLine}</p>
                                </div>

                                <div className="action-buttons">
                                    <button className="action-btn primary" onClick={resetWorkflow}>
                                        Analyze Another Document
                                    </button>
                                    <button
                                        className="action-btn secondary"
                                        onClick={switchToBrowserMode}
                                    >
                                        Ask Follow-up Questions
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Assistant Mode Chat Display */}
                        {threadId && assistantMessages.length > 0 && (
                            <div className="assistant-chat-section">
                                <div className="section-header">
                                    <h2>💬 Ask Questions About Your Document</h2>
                                    <p>Get detailed explanations about any aspect of your analysis</p>
                                </div>
                                <div className="assistant-chat-messages">
                                    {assistantMessages.map((message, index) => (
                                        <div key={index} className={`chat-message ${message.role}`}>
                                            {message.role === 'user' ? (
                                                <div className="user-message">
                                                    <i className="fas fa-user"></i>
                                                    <span>{message.content}</span>
                                                </div>
                                            ) : (
                                                <div className="assistant-response">
                                                    <i className="fas fa-robot"></i>
                                                    <div className="response-content">
                                                        <ReactMarkdown rehypePlugins={[rehypeHighlight]}>
                                                            {message.content}
                                                        </ReactMarkdown>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {isProcessing && (
                            <div className="loading-overlay">
                                <div className="loading-content">
                                    <div className="spinner"></div>
                                    <p>
                                        {currentStep === 'upload' && 'Analyzing document...'}
                                        {currentStep === 'summary' && 'Generating questions...'}
                                        {currentStep === 'questions' && 'Calculating your risk...'}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    // Browser Mode Content (Conversation History)
                    <>
                        <VoiceWaveVisualizer
                            isListening={false}
                            isSpeaking={isSpeaking}
                            isProcessing={isTyping}
                            message=""
                            isStopped={isStopped}
                        />

                        {(isTyping || displayedResponse || (!currentConversation.isNew && currentConversation.messages.length > 0)) && (
                            <div className="wave-response-overlay">
                                {isTyping ? (
                                    <div className="thinking-state">
                                        <h2>{getWaveMessage()}</h2>
                                        <div className="thinking-dots">
                                            <span>.</span><span>.</span><span>.</span>
                                        </div>
                                    </div>
                                ) : displayedResponse ? (
                                    <div className="response-content">
                                        <ReactMarkdown rehypePlugins={[rehypeHighlight]}>
                                            {latestReply || displayedResponse}
                                        </ReactMarkdown>

                                        <div className="response-actions">
                                            <button
                                                className="wave-voice-btn"
                                                onClick={() => handleReadAloud(displayedResponse)}
                                            >
                                                <i className={`fas fa-${isSpeaking ? 'stop' : 'volume-up'}`}></i>
                                                {isSpeaking ? 'Stop' : 'Listen'}
                                            </button>
                                            <button
                                                className="close-response-btn"
                                                onClick={() => setDisplayedResponse(null)}
                                            >
                                                <i className="fas fa-times"></i>
                                                Close
                                            </button>
                                        </div>
                                    </div>
                                ) : currentConversation.messages.length > 0 ? (
                                    <div className="full-conversation">
                                        <div className="conversation-header">
                                            <h3>Conversation History</h3>
                                            <button
                                                className="close-conversation-btn"
                                                onClick={() => setDisplayedResponse(null)}
                                            >
                                                <i className="fas fa-times"></i>
                                            </button>
                                        </div>
                                        <div className="conversation-messages">
                                            {currentConversation.messages.map((message, index) => (
                                                <div key={index} className={`message ${message.role}`}>
                                                    <div className="message-content">
                                                        {message.role === 'user' ? (
                                                            <div className="user-message">
                                                                <i className="fas fa-user"></i>
                                                                <span>{message.content}</span>
                                                            </div>
                                                        ) : (
                                                            <div className="assistant-message">
                                                                <i className="fas fa-robot"></i>
                                                                <div className="assistant-content">
                                                                    <ReactMarkdown rehypePlugins={[rehypeHighlight]}>
                                                                        {message.content}
                                                                    </ReactMarkdown>
                                                                    <button
                                                                        className="message-voice-btn"
                                                                        onClick={() => handleReadAloud(message.content)}
                                                                        title="Read aloud"
                                                                    >
                                                                        <i className="fas fa-volume-up"></i>
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ) : null}

                                {isTyping && (
                                    <div className="wave-controls">
                                        <button
                                            className="stop-processing-btn"
                                            onClick={handleStopProcessing}
                                        >
                                            <i className="fas fa-stop"></i>
                                            Stop Processing
                                        </button>
                                    </div>
                                )}

                                {isStopped && !isTyping && (
                                    <div className="wave-controls">
                                        <button
                                            className="start-listening-btn"
                                            onClick={startListening}
                                        >
                                            <i className="fas fa-play"></i>
                                            Resume
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Right Side: Control Sidebar (Always visible) */}
            <div className="control-sidebar">
                {/* Mode Toggle */}
                <div className="mode-toggle-header">
                    <button
                        className={`mode-btn ${currentMode === 'assistant' ? 'active' : ''}`}
                        onClick={() => setCurrentMode('assistant')}
                    >
                        🤖 Assistant
                    </button>
                    <button
                        className={`mode-btn ${currentMode === 'browser' ? 'active' : ''}`}
                        onClick={() => setCurrentMode('browser')}
                    >
                        🌐 Browser
                    </button>
                </div>

                {/* Chat Management */}
                <div className="chat-management">
                    <div className="new-chat-section">
                        <button className="new-chat-btn" onClick={createNewConversation}>
                            <i className="fas fa-plus"></i>
                            New Chat
                        </button>
                    </div>

                    {allConversations.length > 0 && (
                        <div className="previous-conversations">
                            <h4>Previous Conversations</h4>
                            <div className="conversation-list">
                                {allConversations.map((conversation) => (
                                    <div
                                        key={conversation.threadId}
                                        className="conversation-item"
                                        onClick={() => {
                                            switchToConversation(conversation.threadId);
                                            setCurrentMode('browser');
                                        }}
                                    >
                                        <div className="conversation-title">
                                            <i className="fas fa-message"></i>
                                            <span>
                                                {conversation.title.replace("⚖️ Legal: ", "").substring(0, 40)}
                                                {conversation.title.replace("⚖️ Legal: ", "").length > 40 ? "..." : ""}
                                            </span>
                                        </div>
                                        <div className="conversation-actions">
                                            <button
                                                className="delete-conversation-btn"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    deleteConversation(conversation.threadId);
                                                }}
                                                title="Delete conversation"
                                            >
                                                <i className="fas fa-trash"></i>
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="current-chat-status">
                        <h4>Current Chat</h4>
                        {currentConversation.isNew && currentConversation.messages.length === 0 ? (
                            <div className="empty-chat-message">
                                <i className="fas fa-comment-dots"></i>
                                <span>Start a new conversation</span>
                            </div>
                        ) : (
                            <div className="current-chat-info">
                                <div className="chat-message-count">
                                    <i className="fas fa-comments"></i>
                                    <span>{currentConversation.messages.length} messages</span>
                                </div>
                                {currentConversation.messages.length > 0 && (
                                    <div className="latest-message-preview">
                                        {currentConversation.messages[0]?.content?.substring(0, 30)}
                                        {currentConversation.messages[0]?.content?.length > 30 ? "..." : ""}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Input Area */}
                <div className="input-area">
                    <div className="legal-chat-input">
                        <div className="inputBox legal-input">
                            <input
                                type="text"
                                placeholder={currentMode === 'assistant'
                                    ? (threadId ? "Ask questions about your document..." : "Upload a document first to ask questions")
                                    : "Ask any legal question..."
                                }
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && prompt.trim()) {
                                        if (currentMode === 'browser') {
                                            handleSendMessage();
                                        } else if (currentMode === 'assistant' && threadId) {
                                            handleAssistantMessage();
                                        }
                                    }
                                }}
                                disabled={
                                    currentMode === 'browser' ? loading :
                                    (currentMode === 'assistant' && (!threadId || assistantChatLoading))
                                }
                            />
                            <div
                                className={`legal-submit ${
                                    currentMode === 'browser'
                                        ? (loading ? 'disabled' : '')
                                        : ((!threadId || assistantChatLoading) ? 'disabled' : '')
                                }`}
                                onClick={() => {
                                    if (prompt.trim()) {
                                        if (currentMode === 'browser') {
                                            handleSendMessage();
                                        } else if (currentMode === 'assistant' && threadId) {
                                            handleAssistantMessage();
                                        }
                                    }
                                }}
                            >
                                {(currentMode === 'browser' ? loading : assistantChatLoading) ? (
                                    <i className="fas fa-spinner fa-spin"></i>
                                ) : (
                                    <i className="fa-solid fa-paper-plane"></i>
                                )}
                            </div>
                        </div>
                        <p className="info legal-info">
                            ⚖️ This AI provides general legal information, not legal advice. Consult a licensed attorney for specific matters.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default LegalInterface;
