import React, { useState, useEffect } from 'react';
import './DocumentSummary.css';

const DocumentSummary = ({ 
  analysis, 
  onVoiceRequest,
  isVoiceSpeaking = false,
  currentSpeakingItem = null,
  onStopSpeech = () => {}
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [showFullSummary, setShowFullSummary] = useState(false);
  const [expandedTerms, setExpandedTerms] = useState(new Set());
  const [expandedRisks, setExpandedRisks] = useState(new Set());
  const [showAllTerms, setShowAllTerms] = useState(false);
  const [showAllRisks, setShowAllRisks] = useState(false);

  useEffect(() => {
    if (analysis) {
      // Slight delay for smooth animation
      const timer = setTimeout(() => setIsVisible(true), 100);
      return () => clearTimeout(timer);
      
      // Auto-expand critical risks
      const criticalRisks = analysis.risks?.filter(risk => risk.level === 'Critical').map(risk => risk.id);
      if (criticalRisks?.length > 0) {
        setExpandedRisks(new Set(criticalRisks));
      }
    }
  }, [analysis]);

  if (!analysis) return null;

  const handleReadSummary = () => {
    onVoiceRequest?.(analysis.summary, 'summary');
  };

  const handleTermClick = (term) => {
    const isExpanded = expandedTerms.has(term.id);
    const newExpanded = new Set(expandedTerms);
    
    if (isExpanded) {
      newExpanded.delete(term.id);
    } else {
      newExpanded.add(term.id);
      // Generate extended explanation for voice
      const explanation = `Let me explain "${term.term}". ${term.definition}. This term is marked as ${term.importance} importance in your document, which means ${term.importance === 'high' ? 'you should pay close attention to this clause as it significantly impacts your rights and obligations' : term.importance === 'medium' ? 'this is an important clause that affects your contract' : 'this is good to understand but has lower impact on your agreement'}.`;
      onVoiceRequest?.(explanation, 'term', term);
    }
    setExpandedTerms(newExpanded);
  };

  const handleRiskClick = (risk) => {
    const isExpanded = expandedRisks.has(risk.id);
    const newExpanded = new Set(expandedRisks);
    
    if (isExpanded) {
      newExpanded.delete(risk.id);
    } else {
      newExpanded.add(risk.id);
      // Generate extended explanation for voice
      const explanation = `Risk Alert: This is a ${risk.level.toLowerCase()} level risk in the ${risk.category.toLowerCase()} category. ${risk.reasoning} ${risk.recommendation || 'I recommend reviewing this section carefully with a legal professional.'}`;
      onVoiceRequest?.(explanation, 'risk', risk);
    }
    setExpandedRisks(newExpanded);
  };

  const handleExplainAllTerms = () => {
    const allTermsExplanation = `Let me explain all the key terms in your document. ${analysis.keyTerms.map(term => `${term.term}: ${term.definition}`).join('. ')}.`;
    onVoiceRequest?.(allTermsExplanation, 'all-terms');
    setShowAllTerms(true);
  };

  const handleExplainAllRisks = () => {
    const allRisksExplanation = `Here are all the risks I found in your document. ${analysis.risks.map(risk => `${risk.level} risk: ${risk.title}. ${risk.reasoning}`).join('. ')}.`;
    onVoiceRequest?.(allRisksExplanation, 'all-risks');
    setShowAllRisks(true);
  };

  const getRiskLevelColor = (level) => {
    switch (level.toLowerCase()) {
      case 'critical': return '#e74c3c';
      case 'high': return '#f39c12';
      case 'medium': return '#3498db';
      case 'low': return '#2ecc71';
      default: return '#95a5a6';
    }
  };

  const getImportanceColor = (importance) => {
    switch (importance?.toLowerCase()) {
      case 'high': return '#e74c3c';
      case 'medium': return '#f39c12';
      case 'low': return '#2ecc71';
      default: return '#3498db';
    }
  };

  const truncateSummary = (text, wordLimit = 30) => {
    const words = text.split(' ');
    if (words.length <= wordLimit) return text;
    return words.slice(0, wordLimit).join(' ') + '...';
  };

  return (
    <div className={`document-summary ${isVisible ? 'visible' : ''}`}>
      {/* Header */}
      <div className="summary-header">
        <div className="document-info">
          <h2>Document Analysis Complete</h2>
          <div className="document-meta">
            <span className="file-name">{analysis.fileName}</span>
            <span className="file-size">{analysis.fileSize}</span>
            <span className="upload-date">Analyzed on {analysis.uploadDate}</span>
          </div>
        </div>
        
        <div className="risk-indicator">
          <div 
            className="risk-badge"
            style={{ backgroundColor: getRiskLevelColor(analysis.riskLevel) }}
          >
            {analysis.riskLevel} Risk
          </div>
          <div className="confidence-score">
            {Math.round(analysis.confidence * 100)}% Confidence
          </div>
        </div>
      </div>

      {/* Summary Section */}
      <div className="summary-section">
        <div className="section-header">
          <h3>Executive Summary</h3>
          <button 
            className={`voice-button ${isVoiceSpeaking ? 'speaking' : ''}`}
            onClick={handleReadSummary}
            disabled={isVoiceSpeaking}
            title="Listen to summary"
          >
            <i className="fas fa-volume-up"></i>
            {isVoiceSpeaking ? 'Speaking...' : 'Listen'}
          </button>
        </div>
        
        <div className="summary-content">
          <p>
            {showFullSummary ? analysis.summary : truncateSummary(analysis.summary)}
          </p>
          {analysis.summary.split(' ').length > 30 && (
            <button 
              className="expand-button"
              onClick={() => setShowFullSummary(!showFullSummary)}
            >
              {showFullSummary ? 'Show Less' : 'Read More'}
            </button>
          )}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="quick-stats">
        <div className="stat-card">
          <div className="stat-number">{analysis.keyTerms.length}</div>
          <div className="stat-label">Key Terms</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{analysis.risks.length}</div>
          <div className="stat-label">Risks Found</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">
            {analysis.risks.filter(r => r.level === 'Critical' || r.level === 'High').length}
          </div>
          <div className="stat-label">High Priority</div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="action-buttons">
        <button className="action-btn primary">
          <i className="fas fa-list"></i>
          View Detailed Analysis
        </button>
        <button className="action-btn secondary">
          <i className="fas fa-download"></i>
          Export Report
        </button>
        <button className="action-btn secondary">
          <i className="fas fa-share-alt"></i>
          Share Analysis
        </button>
      </div>

      {/* Interactive Cards Section */}
      <div className="interactive-section">
        {/* Enhanced Key Terms Card */}
        <div className="interactive-card terms-card">
          <div className="card-header">
            <div className="header-left">
              <h4>
                <i className="fas fa-key"></i>
                Key Terms Preview
              </h4>
              <span className="term-count">{analysis.keyTerms.length} terms found</span>
            </div>
            <div className="header-actions">
              {isVoiceSpeaking && (
                <button className="stop-button" onClick={onStopSpeech}>
                  <i className="fas fa-stop"></i>
                </button>
              )}
              <button className="voice-button" onClick={handleExplainAllTerms} disabled={isVoiceSpeaking}>
                <i className="fas fa-volume-up"></i>
                Explain All
              </button>
            </div>
          </div>

          <div className="terms-list">
            {analysis.keyTerms.slice(0, showAllTerms ? analysis.keyTerms.length : 3).map((term) => (
              <div key={term.id} className={`term-item ${expandedTerms.has(term.id) ? 'expanded' : ''} ${currentSpeakingItem?.id === term.id ? 'speaking' : ''}`}>
                <div className="term-header" onClick={() => handleTermClick(term)}>
                  <div className="term-info">
                    <span className="term-name">{term.term}</span>
                    <span 
                      className="importance-badge"
                      style={{ backgroundColor: getImportanceColor(term.importance) }}
                    >
                      {term.importance?.toUpperCase() || 'STANDARD'}
                    </span>
                  </div>
                  <div className="term-controls">
                    <button className="expand-button">
                      <i className={`fas fa-chevron-${expandedTerms.has(term.id) ? 'up' : 'down'}`}></i>
                    </button>
                  </div>
                </div>
                
                {expandedTerms.has(term.id) && (
                  <div className="term-content">
                    <p className="term-definition">{term.definition}</p>
                    <div className="term-actions">
                      <button 
                        className="explain-button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTermClick(term);
                        }}
                        disabled={isVoiceSpeaking}
                      >
                        <i className="fas fa-volume-up"></i>
                        {currentSpeakingItem?.id === term.id ? 'Speaking...' : 'Explain'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
            
            {!showAllTerms && analysis.keyTerms.length > 3 && (
              <button className="show-more-button" onClick={() => setShowAllTerms(true)}>
                <i className="fas fa-plus"></i>
                Show {analysis.keyTerms.length - 3} more terms
              </button>
            )}
          </div>
        </div>

        {/* Enhanced Risks Card */}
        <div className="interactive-card risks-card">
          <div className="card-header">
            <div className="header-left">
              <h4>
                <i className="fas fa-exclamation-triangle"></i>
                Top Risks Preview
              </h4>
              <span className="risk-count">{analysis.risks.length} risks identified</span>
            </div>
            <div className="header-actions">
              {isVoiceSpeaking && (
                <button className="stop-button" onClick={onStopSpeech}>
                  <i className="fas fa-stop"></i>
                </button>
              )}
              <button className="voice-button" onClick={handleExplainAllRisks} disabled={isVoiceSpeaking}>
                <i className="fas fa-volume-up"></i>
                Explain All
              </button>
            </div>
          </div>

          <div className="risks-list">
            {analysis.risks.slice(0, showAllRisks ? analysis.risks.length : 2).map((risk) => (
              <div key={risk.id} className={`risk-item ${expandedRisks.has(risk.id) ? 'expanded' : ''} ${currentSpeakingItem?.id === risk.id ? 'speaking' : ''}`}>
                <div className="risk-header" onClick={() => handleRiskClick(risk)}>
                  <div className="risk-indicator">
                    <div 
                      className="risk-level-badge"
                      style={{ backgroundColor: getRiskLevelColor(risk.level) }}
                    >
                      {risk.level.toUpperCase()}
                    </div>
                    <div className="risk-info">
                      <span className="risk-title">{risk.title}</span>
                      <span className="risk-category">{risk.category}</span>
                    </div>
                  </div>
                  <div className="risk-controls">
                    <button className="expand-button">
                      <i className={`fas fa-chevron-${expandedRisks.has(risk.id) ? 'up' : 'down'}`}></i>
                    </button>
                  </div>
                </div>
                
                {expandedRisks.has(risk.id) && (
                  <div className="risk-content">
                    <p className="risk-description">{risk.description}</p>
                    <div className="risk-reasoning">
                      <h6>Why this is risky:</h6>
                      <p>{risk.reasoning}</p>
                    </div>
                    {risk.recommendation && (
                      <div className="risk-recommendation">
                        <h6>Recommendation:</h6>
                        <p>{risk.recommendation}</p>
                      </div>
                    )}
                    <div className="risk-actions">
                      <button 
                        className="explain-button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRiskClick(risk);
                        }}
                        disabled={isVoiceSpeaking}
                      >
                        <i className="fas fa-volume-up"></i>
                        {currentSpeakingItem?.id === risk.id ? 'Speaking...' : 'Explain Risk'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
            
            {!showAllRisks && analysis.risks.length > 2 && (
              <button className="show-more-button" onClick={() => setShowAllRisks(true)}>
                <i className="fas fa-plus"></i>
                Show {analysis.risks.length - 2} more risks
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Next Steps */}
      <div className="next-steps">
        <h4>Recommended Next Steps</h4>
        <div className="steps-list">
          <div className="step-item">
            <div className="step-number">1</div>
            <span>Review high-priority risks in the sidebar</span>
          </div>
          <div className="step-item">
            <div className="step-number">2</div>
            <span>Understand key legal terms and definitions</span>
          </div>
          <div className="step-item">
            <div className="step-number">3</div>
            <span>Consider consulting with a legal professional</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentSummary;