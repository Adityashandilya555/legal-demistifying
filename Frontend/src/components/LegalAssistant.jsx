import React, { useState, useContext } from 'react';
import VoiceAgent from './VoiceAgent/VoiceAgent';
import DocumentDropzone from './DocumentUpload/DocumentDropzone';
import DocumentSummary from './DocumentUpload/DocumentSummary';
import LegalSidebar from './Sidebar/LegalSidebar';
import useVoiceAgent from '../hooks/useVoiceAgent';
import { MyContext } from '../MyContext.jsx';
import './LegalAssistant.css';

const LegalAssistant = () => {
  const { setViewMode } = useContext(MyContext);
  const [documentAnalysis, setDocumentAnalysis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);

  const {
    isListening,
    isSpeaking,
    currentMessage,
    voiceEnabled,
    speak,
    startListening,
    stopSpeech,
    toggleVoice
  } = useVoiceAgent();

  // Handle file upload
  const handleFileUpload = (file) => {
    setUploadedFile(file);
    console.log('File uploaded:', file.name);
  };

  // Handle analysis start
  const handleAnalysisStart = (file) => {
    setIsAnalyzing(true);
    setDocumentAnalysis(null);
    setSidebarOpen(false);
    
    // Voice feedback
    speak(`I'm analyzing your document: ${file.name}. This may take a moment.`);
  };

  // Handle analysis complete
  const handleAnalysisComplete = (analysis) => {
    setDocumentAnalysis(analysis);
    setIsAnalyzing(false);
    
    // Voice feedback with summary
    const summaryIntro = `Analysis complete! I found ${analysis.risks.length} potential risks and ${analysis.keyTerms.length} key terms in your document.`;
    speak(summaryIntro);
    
    // Auto-open sidebar after a delay
    setTimeout(() => {
      setSidebarOpen(true);
    }, 2000);
  };

  // Handle voice requests from sidebar and document summary
  const handleVoiceRequest = (content, type, item) => {
    if (isSpeaking) {
      stopSpeech();
    }
    speak(content);
  };

  // Get current agent state
  const getAgentMessage = () => {
    if (isAnalyzing) {
      return "I'm carefully analyzing your legal document...";
    }
    if (isSpeaking && currentMessage) {
      return currentMessage;
    }
    if (documentAnalysis) {
      return "Document analysis complete! Check the sidebar for detailed insights.";
    }
    return "Hello! I'm your AI legal assistant. Upload a document to get started.";
  };

  // Welcome messages for demo
  const handleWelcomeDemo = () => {
    const welcomeMessage = "Welcome to your AI legal assistant! I can analyze contracts, agreements, and legal documents to identify key terms and potential risks. Simply drag and drop a document or click browse to upload one. I'll explain everything in simple terms and help you understand what to watch out for.";
    speak(welcomeMessage);
  };

  const handleFeaturesDemo = () => {
    const featuresMessage = "Here's what I can do for you: First, I'll analyze your legal documents and provide a plain-English summary. Second, I'll identify key legal terms and explain them clearly. Third, I'll highlight potential risks and explain why they matter. Fourth, I'll provide recommendations to help protect your interests. You can click on any term or risk in the sidebar to hear detailed explanations.";
    speak(featuresMessage);
  };

  return (
    <div className="immersive-layout">
      {/* Left Side: Voice Agent and Content */}
      <div className="wave-area">
        {/* Voice Agent */}
        <VoiceAgent
          isListening={isListening}
          isSpeaking={isSpeaking}
          message={getAgentMessage()}
        />

        {/* Content Overlay */}
        <div className="wave-response-overlay">
          {/* Document Upload or Summary */}
          {!documentAnalysis && !isAnalyzing && (
            <div className="upload-content">
              <DocumentDropzone
                onFileUpload={handleFileUpload}
                onAnalysisStart={handleAnalysisStart}
                onAnalysisComplete={handleAnalysisComplete}
                isAnalyzing={isAnalyzing}
              />
              
              {/* Demo Buttons */}
              {!uploadedFile && (
                <div className="demo-section">
                  <h3>Try These Voice Demos</h3>
                  <div className="demo-buttons">
                    <button 
                      className="demo-btn"
                      onClick={handleWelcomeDemo}
                      disabled={isSpeaking}
                    >
                      <i className="fas fa-play-circle"></i>
                      Welcome Tour
                    </button>
                    <button 
                      className="demo-btn"
                      onClick={handleFeaturesDemo}
                      disabled={isSpeaking}
                    >
                      <i className="fas fa-list-ul"></i>
                      Feature Overview
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {documentAnalysis && (
            <DocumentSummary
              analysis={documentAnalysis}
              onVoiceRequest={handleVoiceRequest}
              isVoiceSpeaking={isSpeaking}
              onStopSpeech={stopSpeech}
              currentSpeakingItem={null}
            />
          )}

          {isAnalyzing && uploadedFile && (
            <div className="analyzing-status">
              <div className="analyzing-content">
                <div className="analyzing-spinner">
                  <div className="spinner-ring"></div>
                  <div className="spinner-ring"></div>
                  <div className="spinner-ring"></div>
                </div>
                <h3>Analyzing: {uploadedFile.name}</h3>
                <p>Extracting key terms and identifying potential risks...</p>
                <div className="progress-steps">
                  <div className="step active">
                    <i className="fas fa-file-text"></i>
                    <span>Reading Document</span>
                  </div>
                  <div className="step active">
                    <i className="fas fa-search"></i>
                    <span>Analyzing Content</span>
                  </div>
                  <div className="step">
                    <i className="fas fa-exclamation-triangle"></i>
                    <span>Identifying Risks</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Voice Controls Overlay */}
        {isSpeaking && (
          <div className="speaking-controls">
            <button
              className="stop-speaking-btn"
              onClick={stopSpeech}
              title="Stop speaking"
            >
              <i className="fas fa-stop"></i>
              Stop Speaking
            </button>
          </div>
        )}
      </div>

      {/* Right Side: Control Sidebar */}
      <div className="control-sidebar">
        {/* Mode Toggle Header */}
        <div className="mode-toggle-header">
          <button className="mode-btn active">
            🤖 Assistant
          </button>
          <button 
            className="mode-btn"
            onClick={() => setViewMode('legal-chat')}
          >
            🌐 Browser
          </button>
        </div>

        {/* Document Summary Section */}
        {documentAnalysis ? (
          <div className="document-summary-section">
            <div className="summary-header">
              <h3>
                <i className="fas fa-file-text"></i>
                Document Summary
              </h3>
              <div className="voice-controls">
                <button
                  className={`voice-toggle ${voiceEnabled ? 'enabled' : 'disabled'}`}
                  onClick={toggleVoice}
                  title={voiceEnabled ? 'Disable voice' : 'Enable voice'}
                >
                  <i className={`fas fa-volume-${voiceEnabled ? 'up' : 'mute'}`}></i>
                </button>
              </div>
            </div>
            
            <div className="summary-content">
              <div className="summary-text">
                {documentAnalysis.summary}
              </div>
              
              <button 
                className="listen-summary-btn"
                onClick={() => handleVoiceRequest(documentAnalysis.summary, 'summary')}
                disabled={isSpeaking}
              >
                <i className="fas fa-volume-up"></i>
                Listen to Summary
              </button>
            </div>

            {/* Stats Grid */}
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-number">{documentAnalysis.keyTerms?.length || 0}</div>
                <div className="stat-label">KEY TERMS</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">{documentAnalysis.risks?.length || 0}</div>
                <div className="stat-label">RISKS FOUND</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">{documentAnalysis.highPriorityRisks?.length || 0}</div>
                <div className="stat-label">HIGH PRIORITY</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">{documentAnalysis.confidence || 89}%</div>
                <div className="stat-label">CONFIDENCE</div>
              </div>
            </div>

            {/* Navigation Sections */}
            {documentAnalysis.keyTerms?.length > 0 && (
              <div className="navigation-section">
                <h4>
                  <i className="fas fa-key"></i>
                  Jump to Key Terms
                  <span className="count-badge">{documentAnalysis.keyTerms.length}</span>
                </h4>
                <div className="navigation-items">
                  {documentAnalysis.keyTerms.slice(0, 5).map((term, index) => (
                    <button 
                      key={index}
                      className="nav-item"
                      onClick={() => handleVoiceRequest(term.explanation, 'keyTerm', term)}
                    >
                      {term.term}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {documentAnalysis.risks?.length > 0 && (
              <div className="navigation-section">
                <h4>
                  <i className="fas fa-exclamation-triangle"></i>
                  Jump to Risks
                  <span className="count-badge">{documentAnalysis.risks.length}</span>
                </h4>
                <div className="navigation-items">
                  {documentAnalysis.risks.slice(0, 5).map((risk, index) => (
                    <button 
                      key={index}
                      className={`nav-item risk-${risk.severity?.toLowerCase() || 'medium'}`}
                      onClick={() => handleVoiceRequest(risk.explanation, 'risk', risk)}
                    >
                      {risk.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="no-document-state">
            <div className="welcome-content">
              <h3>
                <i className="fas fa-upload"></i>
                Upload Document
              </h3>
              <p>Upload a legal document to see AI-powered analysis with document summary, key terms, and risk assessment.</p>
              
              <div className="voice-controls-section">
                <h4>Voice Settings</h4>
                <button
                  className={`voice-toggle-btn ${voiceEnabled ? 'enabled' : 'disabled'}`}
                  onClick={toggleVoice}
                >
                  <i className={`fas fa-volume-${voiceEnabled ? 'up' : 'mute'}`}></i>
                  Voice {voiceEnabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Status Section */}
        <div className="status-section">
          <h4>Status</h4>
          <div className="status-items">
            {documentAnalysis && (
              <>
                <div className="status-item">
                  <i className="fas fa-file-check"></i>
                  <span>Document: {documentAnalysis.fileName}</span>
                </div>
                <div className="status-item">
                  <i className="fas fa-shield-alt"></i>
                  <span>Risk Level: {documentAnalysis.riskLevel}</span>
                </div>
              </>
            )}
            
            <div className="status-item">
              <i className={`fas fa-circle ${isSpeaking ? 'speaking' : isListening ? 'listening' : 'idle'}`}></i>
              <span>{isSpeaking ? 'Speaking' : isListening ? 'Listening' : 'Ready'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LegalAssistant;