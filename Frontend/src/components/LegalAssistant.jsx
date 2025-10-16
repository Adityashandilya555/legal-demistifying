import React, { useState, useContext } from 'react';
import DocumentDropzone from './DocumentUpload/DocumentDropzone';
import { MyContext } from '../MyContext.jsx';
import './LegalAssistant.css';

const LegalAssistant = React.memo(() => {
  const { setViewMode } = useContext(MyContext);
  
  // Workflow state management
  const [currentStep, setCurrentStep] = useState('upload'); // upload, summary, questions, risk
  const [threadId, setThreadId] = useState(null);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Step data
  const [documentAnalysis, setDocumentAnalysis] = useState(null);
  const [fullAnalysisText, setFullAnalysisText] = useState('');
  const [questions, setQuestions] = useState([]);
  const [userAnswers, setUserAnswers] = useState([]);
  const [riskAssessment, setRiskAssessment] = useState(null);
  const [fullRiskText, setFullRiskText] = useState('');
  
  // Memoize heavy calculations to prevent re-renders during scroll
  const memoizedAnalysis = React.useMemo(() => documentAnalysis, [documentAnalysis]);
  const memoizedQuestions = React.useMemo(() => questions, [questions]);
  const memoizedRiskAssessment = React.useMemo(() => riskAssessment, [riskAssessment]);
  
  // Memoize expensive operations
  const memoizedClauses = React.useMemo(() => {
    return documentAnalysis?.clauses || [];
  }, [documentAnalysis?.clauses]);
  
  const memoizedFinancialTerms = React.useMemo(() => {
    return documentAnalysis?.financialTerms || [];
  }, [documentAnalysis?.financialTerms]);

  // Step 1: Handle file upload and initial analysis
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

  // Step 2: Generate questions based on analysis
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

  // Step 3: Calculate financial risk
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

  // Handle answer change
  const handleAnswerChange = (index, value) => {
    const newAnswers = [...userAnswers];
    newAnswers[index] = value;
    setUserAnswers(newAnswers);
  };

  // Reset workflow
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
  };

  return (
    <div className="legal-assistant">
      {/* Header */}
      <header className="assistant-header">
        <div className="header-content">
          <h1>⚖️ Legal Document Demystifier</h1>
          <p>Transform complex legal jargon into clear, understandable guidance</p>
        </div>
        
        <div className="mode-switcher">
          <button 
            className="mode-btn active"
            title="Agent Mode - Interactive AI assistant"
          >
            🤖 Assistant
          </button>
          <button 
            className="mode-btn"
            onClick={() => setViewMode('legal-chat')}
            title="Browser Mode - Chat interface"
          >
            🌐 Browser
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        <div className="content-container">
          {/* Document Summary Sidebar */}
          {(documentAnalysis || fullAnalysisText) && (
            <div className="document-sidebar">
              <div className="sidebar-header">
                <h3>📄 Document Summary</h3>
                <button 
                  className="sidebar-toggle"
                  onClick={() => document.querySelector('.document-sidebar').classList.toggle('collapsed')}
                >
                  ⚡
                </button>
              </div>
              <div className="sidebar-content">
                {documentAnalysis && (
                  <>
                    <div className="summary-item">
                      <strong>Type:</strong> {documentAnalysis.documentType}
                    </div>
                    <div className="summary-item">
                      <strong>Summary:</strong>
                      <p>{documentAnalysis.summary}</p>
                    </div>
                    {documentAnalysis.clauses && documentAnalysis.clauses.length > 0 && (
                      <div className="summary-item">
                        <strong>Key Risks:</strong>
                        <div className="risk-indicators">
                          {documentAnalysis.clauses.map(clause => (
                            <span 
                              key={clause.clauseId} 
                              className={`risk-indicator ${clause.riskLevel?.toLowerCase()}`}
                              title={`${clause.title}: ${clause.riskReason}`}
                            >
                              {clause.riskLevel}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {documentAnalysis.financialTerms && documentAnalysis.financialTerms.length > 0 && (
                      <div className="summary-item">
                        <strong>Financial Terms:</strong>
                        <ul>
                          {documentAnalysis.financialTerms.slice(0, 3).map((term, idx) => (
                            <li key={idx}>{term.type}: {term.amount}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
          
          <div className={`main-content-area ${(documentAnalysis || fullAnalysisText) ? 'with-sidebar' : ''}`}>
          {/* Step Progress Indicator */}
          {currentStep !== 'upload' && (
            <div className="step-progress">
              <div className="progress-bar">
                <div className={`progress-step ${currentStep === 'summary' ? 'active' : currentStep === 'questions' || currentStep === 'risk' ? 'completed' : ''}`}>
                  <span>1</span>
                  <label>Analysis</label>
                </div>
                <div className={`progress-step ${currentStep === 'questions' ? 'active' : currentStep === 'risk' ? 'completed' : ''}`}>
                  <span>2</span>
                  <label>Questions</label>
                </div>
                <div className={`progress-step ${currentStep === 'risk' ? 'active completed' : ''}`}>
                  <span>3</span>
                  <label>Risk Assessment</label>
                </div>
              </div>
            </div>
          )}

          {/* Step 1: Upload Section */}
          {currentStep === 'upload' && (
            <div className="upload-section">
              <DocumentDropzone
                onFileUpload={handleFileUpload}
                isAnalyzing={isProcessing}
              />
              
              {/* Info Cards */}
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

          {/* Step 2: Document Analysis Summary */}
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

                {/* Clauses with Risk Levels */}
                <div className="clauses-section">
                  <h4>Key Clauses Identified:</h4>
                  <div className="clauses-grid">
                    {memoizedClauses.map((clause) => (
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

                {/* Financial Terms */}
                {memoizedFinancialTerms.length > 0 && (
                  <div className="financial-terms">
                    <h4>Financial Obligations:</h4>
                    <div className="terms-list">
                      {memoizedFinancialTerms.map((term, index) => (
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
                  {isProcessing ? (
                    <><i className="fas fa-spinner fa-spin"></i> Generating Questions...</>
                  ) : (
                    <><i className="fas fa-arrow-right"></i> Continue to Risk Assessment</>
                  )}
                </button>
                <button className="action-btn secondary" onClick={resetWorkflow}>
                  <i className="fas fa-upload"></i> Upload New Document
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Questions Section */}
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
                  {isProcessing ? (
                    <><i className="fas fa-spinner fa-spin"></i> Calculating Risk...</>
                  ) : (
                    <><i className="fas fa-calculator"></i> Calculate My Risk</>
                  )}
                </button>
                <button 
                  className="action-btn secondary"
                  onClick={() => setCurrentStep('summary')}
                >
                  <i className="fas fa-arrow-left"></i> Back to Analysis
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Risk Assessment Results */}
          {currentStep === 'risk' && riskAssessment && (
            <div className="risk-section">
              <div className="section-header">
                <h2>📊 Your Personalized Risk Assessment</h2>
                <div className={`risk-score-badge risk-${riskAssessment.overallRiskLevel?.toLowerCase()}`}>
                  <span className="risk-level">{riskAssessment.overallRiskLevel} RISK</span>
                  <span className="risk-score">{riskAssessment.riskScore}/100</span>
                </div>
              </div>

              {/* Financial Exposure */}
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

              {/* Specific Risks */}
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

              {/* Recommendations */}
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

              {/* Red Flags */}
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

              {/* Bottom Line */}
              <div className="bottom-line">
                <h3>🎯 Bottom Line</h3>
                <p className="conclusion">{riskAssessment.bottomLine}</p>
              </div>

              <div className="action-buttons">
                <button className="action-btn primary" onClick={resetWorkflow}>
                  <i className="fas fa-plus"></i> Analyze Another Document
                </button>
                <button 
                  className="action-btn secondary"
                  onClick={() => {
                    // Pass analysis context to browser mode via sessionStorage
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
                    setViewMode('legal-chat');
                  }}
                >
                  <i className="fas fa-comments"></i>
                  Ask Follow-up Questions
                </button>
              </div>
            </div>
          )}

          {/* Loading Overlay */}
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
        </div>
      </main>

      {/* Footer */}
      <footer className="assistant-footer">
        <div className="disclaimer">
          <div className="disclaimer-header">
            <i className="fas fa-info-circle"></i>
            <span>Important Legal Notice</span>
          </div>
          <div className="disclaimer-content">
            <p>This AI provides educational guidance to help you understand legal documents. It is not legal advice. Always consult with a qualified attorney for important legal decisions.</p>
          </div>
        </div>
      </footer>
    </div>
  );
});

export default LegalAssistant;