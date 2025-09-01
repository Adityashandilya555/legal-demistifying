import React, { useState } from 'react';
import './RiskPanel.css';

const RiskPanel = ({ 
  risks = [], 
  onVoiceRequest,
  isVoiceSpeaking = false 
}) => {
  const [expandedRisk, setExpandedRisk] = useState(null);
  const [filterLevel, setFilterLevel] = useState('all');

  // Filter risks based on level
  const filteredRisks = risks.filter(risk => 
    filterLevel === 'all' || risk.level.toLowerCase() === filterLevel.toLowerCase()
  );

  // Sort risks by severity
  const sortedRisks = [...filteredRisks].sort((a, b) => {
    const levelOrder = { 'critical': 4, 'high': 3, 'medium': 2, 'low': 1 };
    return (levelOrder[b.level.toLowerCase()] || 0) - (levelOrder[a.level.toLowerCase()] || 0);
  });

  // Group risks by category
  const risksByCategory = sortedRisks.reduce((groups, risk) => {
    const category = risk.category || 'Other';
    if (!groups[category]) groups[category] = [];
    groups[category].push(risk);
    return groups;
  }, {});

  const handleRiskClick = (risk) => {
    const content = `Risk Alert: ${risk.title}. ${risk.reasoning} ${risk.recommendation || ''}`;
    onVoiceRequest?.(content, 'risk', risk);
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

  const getRiskIcon = (level) => {
    switch (level.toLowerCase()) {
      case 'critical': return 'fas fa-times-circle';
      case 'high': return 'fas fa-exclamation-triangle';
      case 'medium': return 'fas fa-exclamation-circle';
      case 'low': return 'fas fa-info-circle';
      default: return 'fas fa-question-circle';
    }
  };

  const getCategoryIcon = (category) => {
    switch (category.toLowerCase()) {
      case 'financial': return 'fas fa-dollar-sign';
      case 'legal': return 'fas fa-gavel';
      case 'operational': return 'fas fa-cogs';
      case 'compliance': return 'fas fa-clipboard-check';
      case 'security': return 'fas fa-shield-alt';
      default: return 'fas fa-flag';
    }
  };

  const getRiskCount = (level) => {
    return risks.filter(risk => risk.level.toLowerCase() === level.toLowerCase()).length;
  };

  return (
    <div className="risk-panel">
      {/* Risk Level Filter */}
      <div className="filter-section">
        <div className="filter-buttons">
          <button 
            className={`filter-btn ${filterLevel === 'all' ? 'active' : ''}`}
            onClick={() => setFilterLevel('all')}
          >
            All Risks
            <span className="filter-count">{risks.length}</span>
          </button>
          <button 
            className={`filter-btn critical ${filterLevel === 'critical' ? 'active' : ''}`}
            onClick={() => setFilterLevel('critical')}
          >
            Critical
            <span className="filter-count">{getRiskCount('critical')}</span>
          </button>
          <button 
            className={`filter-btn high ${filterLevel === 'high' ? 'active' : ''}`}
            onClick={() => setFilterLevel('high')}
          >
            High
            <span className="filter-count">{getRiskCount('high')}</span>
          </button>
          <button 
            className={`filter-btn medium ${filterLevel === 'medium' ? 'active' : ''}`}
            onClick={() => setFilterLevel('medium')}
          >
            Medium
            <span className="filter-count">{getRiskCount('medium')}</span>
          </button>
        </div>
      </div>

      {/* Risk Summary */}
      <div className="risk-summary">
        <div className="summary-item critical">
          <div className="summary-icon">
            <i className="fas fa-times-circle"></i>
          </div>
          <div className="summary-content">
            <div className="summary-number">{getRiskCount('critical')}</div>
            <div className="summary-label">Critical</div>
          </div>
        </div>
        
        <div className="summary-item high">
          <div className="summary-icon">
            <i className="fas fa-exclamation-triangle"></i>
          </div>
          <div className="summary-content">
            <div className="summary-number">{getRiskCount('high')}</div>
            <div className="summary-label">High</div>
          </div>
        </div>
        
        <div className="summary-item medium">
          <div className="summary-icon">
            <i className="fas fa-exclamation-circle"></i>
          </div>
          <div className="summary-content">
            <div className="summary-number">{getRiskCount('medium')}</div>
            <div className="summary-label">Medium</div>
          </div>
        </div>
      </div>

      {/* Risks List */}
      <div className="risks-list">
        {sortedRisks.length > 0 ? (
          Object.entries(risksByCategory).map(([category, categoryRisks]) => (
            <div key={category} className="category-group">
              <div className="category-header">
                <i className={getCategoryIcon(category)}></i>
                <span className="category-title">{category}</span>
                <span className="category-count">{categoryRisks.length}</span>
              </div>

              <div className="category-risks">
                {categoryRisks.map((risk) => (
                  <div 
                    key={risk.id} 
                    className={`risk-item ${risk.level.toLowerCase()}`}
                  >
                    <div 
                      className="risk-header"
                      onClick={() => setExpandedRisk(
                        expandedRisk === risk.id ? null : risk.id
                      )}
                    >
                      <div className="risk-indicator">
                        <div 
                          className="risk-level-badge"
                          style={{ backgroundColor: getRiskLevelColor(risk.level) }}
                        >
                          <i className={getRiskIcon(risk.level)}></i>
                        </div>
                        <div className="risk-info">
                          <h4 className="risk-title">{risk.title}</h4>
                          <p className="risk-description">{risk.description}</p>
                        </div>
                      </div>
                      <div className="risk-expand">
                        <i className={`fas fa-chevron-${expandedRisk === risk.id ? 'up' : 'down'}`}></i>
                      </div>
                    </div>

                    {expandedRisk === risk.id && (
                      <div className="risk-content">
                        <div className="risk-reasoning">
                          <h5>Why This Is a Risk</h5>
                          <p>{risk.reasoning}</p>
                        </div>

                        {risk.recommendation && (
                          <div className="risk-recommendation">
                            <h5>Recommendation</h5>
                            <p>{risk.recommendation}</p>
                          </div>
                        )}

                        <div className="risk-actions">
                          <button
                            className={`voice-explain-btn ${isVoiceSpeaking ? 'speaking' : ''}`}
                            onClick={() => handleRiskClick(risk)}
                            disabled={isVoiceSpeaking}
                          >
                            <i className="fas fa-volume-up"></i>
                            {isVoiceSpeaking ? 'Explaining...' : 'Explain Risk'}
                          </button>
                          
                          <button className="mitigation-btn">
                            <i className="fas fa-shield-alt"></i>
                            Mitigation Steps
                          </button>
                        </div>

                        <div className="risk-meta">
                          <div className="risk-impact">
                            <span className="meta-label">Impact:</span>
                            <span className="meta-value">{risk.level}</span>
                          </div>
                          <div className="risk-category-meta">
                            <span className="meta-label">Category:</span>
                            <span className="meta-value">{risk.category}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="no-risks">
            <div className="no-risks-icon">
              <i className="fas fa-shield-alt"></i>
            </div>
            <h3>No Risks Found</h3>
            <p>
              {filterLevel === 'all' 
                ? 'No risks were identified in the document analysis.'
                : `No ${filterLevel} level risks found.`
              }
            </p>
          </div>
        )}
      </div>

      {/* Risk Actions */}
      {risks.length > 0 && (
        <div className="risk-actions-footer">
          <button className="action-footer-btn">
            <i className="fas fa-file-export"></i>
            Export Risk Report
          </button>
          <button className="action-footer-btn">
            <i className="fas fa-calendar-plus"></i>
            Schedule Review
          </button>
        </div>
      )}
    </div>
  );
};

export default RiskPanel;