import React, { useState } from 'react';
import './ResourcesPanel.css';

const ResourcesPanel = ({ 
  resources = [], 
  onVoiceRequest,
  isVoiceSpeaking = false 
}) => {
  const [expandedItem, setExpandedItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Filter resources based on search term
  const filteredResources = resources.filter(resource =>
    resource.term.toLowerCase().includes(searchTerm.toLowerCase()) ||
    resource.definition.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Group resources by importance
  const groupedResources = filteredResources.reduce((groups, resource) => {
    const importance = resource.importance || 'medium';
    if (!groups[importance]) groups[importance] = [];
    groups[importance].push(resource);
    return groups;
  }, {});

  const handleTermClick = (resource) => {
    const content = `${resource.term}: ${resource.definition}`;
    const extendedExplanation = generateExtendedExplanation(resource);
    onVoiceRequest?.(extendedExplanation, 'resource', resource);
  };

  const generateExtendedExplanation = (resource) => {
    const baseExplanation = `Let me explain "${resource.term}". ${resource.definition}`;
    
    // Add context-specific explanations
    const contextExplanations = {
      'Force Majeure': `This clause is crucial because it protects parties from liability when extraordinary circumstances beyond their control prevent them from fulfilling contractual obligations. Common examples include natural disasters, wars, terrorist attacks, or government actions that make performance impossible.`,
      
      'Indemnification': `This is a risk-shifting mechanism. When you agree to indemnify someone, you're essentially agreeing to defend them legally and pay for any damages if they're sued because of something related to your actions or the contract. It's important to understand the scope and limits of what you're agreeing to cover.`,
      
      'Liability Cap': `This provision limits your financial exposure under the contract. Without a liability cap, you could potentially be responsible for unlimited damages. It's generally advisable to negotiate reasonable caps that are proportionate to the contract value and your ability to pay.`,
      
      'Termination Clause': `This section outlines how either party can end the contract before it naturally expires. Pay attention to notice periods, penalties, and what happens to work already completed or payments already made.`,
      
      'Governing Law': `This determines which state's or country's laws will apply if there's a dispute. This can significantly impact the outcome of any legal proceedings, so consider choosing a jurisdiction that's favorable to your interests and convenient for resolving disputes.`
    };

    return baseExplanation + ' ' + (contextExplanations[resource.term] || `This term appears in your document and may impact your rights and obligations under the contract.`);
  };

  const getImportanceIcon = (importance) => {
    switch (importance) {
      case 'high': return { icon: 'fas fa-exclamation-circle', color: '#e74c3c' };
      case 'medium': return { icon: 'fas fa-info-circle', color: '#f39c12' };
      case 'low': return { icon: 'fas fa-check-circle', color: '#2ecc71' };
      default: return { icon: 'fas fa-info-circle', color: '#3498db' };
    }
  };

  const getImportanceLabel = (importance) => {
    switch (importance) {
      case 'high': return 'Critical';
      case 'medium': return 'Important';
      case 'low': return 'Good to Know';
      default: return 'Standard';
    }
  };

  const importanceOrder = ['high', 'medium', 'low'];

  return (
    <div className="resources-panel">
      {/* Search Bar */}
      <div className="search-section">
        <div className="search-input-wrapper">
          <i className="fas fa-search search-icon"></i>
          <input
            type="text"
            placeholder="Search legal terms..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          {searchTerm && (
            <button
              className="clear-search"
              onClick={() => setSearchTerm('')}
            >
              <i className="fas fa-times"></i>
            </button>
          )}
        </div>
      </div>

      {/* Results Count */}
      <div className="results-info">
        <span className="results-count">
          {filteredResources.length} term{filteredResources.length !== 1 ? 's' : ''} found
        </span>
        {searchTerm && (
          <span className="search-query">for "{searchTerm}"</span>
        )}
      </div>

      {/* Resources List */}
      <div className="resources-list">
        {filteredResources.length > 0 ? (
          importanceOrder.map(importance => {
            const items = groupedResources[importance];
            if (!items || items.length === 0) return null;

            const { icon, color } = getImportanceIcon(importance);

            return (
              <div key={importance} className="importance-group">
                <div className="group-header">
                  <i className={icon} style={{ color }}></i>
                  <span className="group-title">{getImportanceLabel(importance)}</span>
                  <span className="group-count">{items.length}</span>
                </div>

                <div className="group-items">
                  {items.map((resource) => (
                    <div 
                      key={resource.id} 
                      className={`resource-item ${importance}`}
                    >
                      <div 
                        className="resource-header"
                        onClick={() => setExpandedItem(
                          expandedItem === resource.id ? null : resource.id
                        )}
                      >
                        <div className="resource-title">
                          <h4>{resource.term}</h4>
                          <i className={`fas fa-chevron-${expandedItem === resource.id ? 'up' : 'down'} expand-icon`}></i>
                        </div>
                      </div>

                      {expandedItem === resource.id && (
                        <div className="resource-content">
                          <p className="resource-definition">
                            {resource.definition}
                          </p>
                          
                          <div className="resource-actions">
                            <button
                              className={`voice-explain-btn ${isVoiceSpeaking ? 'speaking' : ''}`}
                              onClick={() => handleTermClick(resource)}
                              disabled={isVoiceSpeaking}
                            >
                              <i className="fas fa-volume-up"></i>
                              {isVoiceSpeaking ? 'Explaining...' : 'Explain'}
                            </button>
                            
                            <button className="learn-more-btn">
                              <i className="fas fa-external-link-alt"></i>
                              Learn More
                            </button>
                          </div>

                          <div className="resource-meta">
                            <div className="importance-badge">
                              <i className={icon} style={{ color }}></i>
                              <span>{getImportanceLabel(importance)}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        ) : (
          <div className="no-results">
            <div className="no-results-icon">
              <i className="fas fa-search"></i>
            </div>
            <h3>No terms found</h3>
            <p>
              {searchTerm 
                ? `No legal terms match "${searchTerm}"`
                : 'No legal terms available'
              }
            </p>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      {resources.length > 0 && (
        <div className="quick-actions">
          <button className="quick-action-btn">
            <i className="fas fa-list-ul"></i>
            View All Terms
          </button>
          <button className="quick-action-btn">
            <i className="fas fa-download"></i>
            Export Glossary
          </button>
        </div>
      )}
    </div>
  );
};

export default ResourcesPanel;