import "./Chat.css";
import React, { useState, useContext, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import VoiceWaveVisualizer from "./components/VoiceAgent/VoiceWaveVisualizer";
import useVoiceAgent from "./hooks/useVoiceAgent";
import useConversationManager from "./hooks/useConversationManager";
import { MyContext } from "./MyContext.jsx";
import "highlight.js/styles/github-dark.css";

function LegalChatMode() {
    const { setViewMode } = useContext(MyContext);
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
    
    // Handle context from assistant mode
    const [assistantContext, setAssistantContext] = useState(null);
    
    React.useEffect(() => {
        // Check for context from assistant mode
        const contextData = sessionStorage.getItem('legalChatContext');
        if (contextData) {
            try {
                const parsedContext = JSON.parse(contextData);
                setAssistantContext(parsedContext);
                
                // Create a new conversation with document context
                if (parsedContext.documentType) {
                    // Start a new conversation
                    createNewConversation();
                    
                    // Pre-populate prompt with context information for the user to send
                    const contextPrompt = `I've analyzed a ${parsedContext.documentType} document and completed a risk assessment. Here's my analysis summary:

**Document Type:** ${parsedContext.documentType}
**Summary:** ${parsedContext.documentSummary || 'Analysis completed'}
${parsedContext.riskAssessment ? `**Risk Level:** ${parsedContext.riskAssessment.overallRiskLevel} with score ${parsedContext.riskAssessment.riskScore}/100` : ''}

Can you help me understand this analysis better and answer follow-up questions?`;
                    
                    setPrompt(contextPrompt);
                }
                
                // Clear the context after using it
                sessionStorage.removeItem('legalChatContext');
            } catch (error) {
                console.error('Error parsing assistant context:', error);
            }
        }
    }, []);

    // Handle message submission
    const handleSendMessage = async () => {
        if (!prompt.trim() || loading) return;

        const message = prompt.trim();
        setPrompt(""); // Clear input immediately
        setIsTyping(true);
        setIsStopped(false);

        const reply = await sendMessage(message);
        
        if (reply) {
            // Animate the response
            animateResponse(reply);
        }
        
        setIsTyping(false);
    };

    // Animate response typing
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

    // Voice controls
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

    // Get wave message
    const getWaveMessage = useCallback(() => {
        if (isTyping) {
            return "Researching legal information...";
        } else if (isSpeaking) {
            return "Reading response aloud...";
        } else {
            return "⚖️ Legal Assistant - Ask me any legal question!";
        }
    }, [isTyping, isSpeaking]);

    return (
        <div className="immersive-layout">
            {/* Left Side: Full Wave Experience */}
            <div className="wave-area">
                <VoiceWaveVisualizer
                    isListening={false}
                    isSpeaking={isSpeaking}
                    isProcessing={isTyping}
                    message=""
                    isStopped={isStopped}
                />
                
                {/* Response or Conversation overlay */}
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
                        
                        {/* Wave Control Buttons */}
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
            </div>

            {/* Right Side: Control Sidebar */}
            <div className="control-sidebar">
                {/* Mode Toggle */}
                <div className="mode-toggle-header">
                    <button 
                        className="mode-btn"
                        onClick={() => setViewMode('voice-agent')}
                    >
                        🤖 Assistant
                    </button>
                    <button className="mode-btn active">
                        🌐 Browser
                    </button>
                </div>

                {/* Chat Management */}
                <div className="chat-management">
                    {/* New Chat Button */}
                    <div className="new-chat-section">
                        <button className="new-chat-btn" onClick={createNewConversation}>
                            <i className="fas fa-plus"></i>
                            New Chat
                        </button>
                    </div>

                    {/* Previous Conversations */}
                    {allConversations.length > 0 && (
                        <div className="previous-conversations">
                            <h4>Previous Conversations</h4>
                            <div className="conversation-list">
                                {allConversations.map((conversation) => (
                                    <div 
                                        key={conversation.threadId} 
                                        className="conversation-item"
                                        onClick={() => switchToConversation(conversation.threadId)}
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

                    {/* Current Chat Status */}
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
                                placeholder="Ask any legal question..."
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && prompt.trim() ? handleSendMessage() : null}
                                disabled={loading}
                            />
                            <div 
                                className={`legal-submit ${loading ? 'disabled' : ''}`}
                                onClick={() => prompt.trim() ? handleSendMessage() : null}
                            >
                                {loading ? (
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

export default LegalChatMode;