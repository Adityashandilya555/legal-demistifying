import React, { useState } from 'react';
import ResourcesPanel from './ResourcesPanel';
import RiskPanel from './RiskPanel';
import './LegalSidebar.css';

const LegalSidebar = ({ 
  analysis, 
  isOpen = false,
  onToggle,
  onVoiceRequest,
  isVoiceSpeaking = false
}) => {
  const [activeTab, setActiveTab] = useState('resources');

  const handleVoiceRequest = (content, type, item) => {
    onVoiceRequest?.(content, type, item);
  };

  return (
    <>
      {/* Sidebar Toggle Button */}
      <button 
        className={`sidebar-toggle ${isOpen ? 'open' : ''}`}
        onClick={onToggle}
        title={isOpen ? 'Close sidebar' : 'Open Resources & Risks'}
      >
        <div className="hamburger-lines">
          <span></span>
          <span></span>
          <span></span>
        </div>
        <div className="sidebar-label">
          <span>R&R</span>
        </div>
      </button>

      {/* Sidebar Overlay */}
      {isOpen && <div className="sidebar-overlay" onClick={onToggle}></div>}

      {/* Sidebar Panel */}
      <div className={`legal-sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <h2>Document Overview</h2>
          <button 
            className="close-button"
            onClick={onToggle}
            title="Close sidebar"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        {analysis ? (
          <>
            {/* Document Overview Section */}
            <div className="document-overview">
              <div className="overview-item">
                <div className="overview-icon">
                  <i className="fas fa-file-alt"></i>
                </div>
                <div className="overview-content">
                  <h4>Document Summary</h4>
                  <p className="overview-text">
                    {analysis.summary?.length > 120 
                      ? `${analysis.summary.substring(0, 120)}...`
                      : analysis.summary
                    }
                  </p>
                  <button 
                    className="read-summary-btn"
                    onClick={() => onVoiceRequest?.(analysis.summary, 'summary')}
                    disabled={isVoiceSpeaking}
                  >
                    <i className="fas fa-volume-up"></i>
                    {isVoiceSpeaking ? 'Speaking...' : 'Listen to Summary'}
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Stats Grid */}
            <div className="sidebar-stats">
              <div className="stat-group">
                <div className="stat-item">
                  <div className="stat-value">{analysis.keyTerms?.length || 0}</div>
                  <div className="stat-label">Key Terms</div>
                </div>
                <div className="stat-item">
                  <div className="stat-value">{analysis.risks?.length || 0}</div>
                  <div className="stat-label">Risks Found</div>
                </div>
              </div>
              <div className="stat-group">
                <div className="stat-item">
                  <div className="stat-value">
                    {analysis.risks?.filter(r => r.level === 'Critical' || r.level === 'High').length || 0}
                  </div>
                  <div className="stat-label">High Priority</div>
                </div>
                <div className="stat-item">
                  <div className="stat-value">{Math.round((analysis.confidence || 0.9) * 100)}%</div>
                  <div className="stat-label">Confidence</div>
                </div>
              </div>
            </div>

            {/* Navigation Shortcuts */}
            <div className="navigation-section">
              <h4 className="section-title">
                <i className="fas fa-compass"></i>
                Quick Navigation
              </h4>
              <div className="nav-buttons">
                <button className="nav-btn" onClick={() => document.querySelector('.terms-card')?.scrollIntoView({ behavior: 'smooth' })}>
                  <i className="fas fa-key"></i>
                  <span>Jump to Key Terms</span>
                  <div className="nav-count">{analysis.keyTerms?.length || 0}</div>
                </button>
                <button className="nav-btn" onClick={() => document.querySelector('.risks-card')?.scrollIntoView({ behavior: 'smooth' })}>
                  <i className="fas fa-exclamation-triangle"></i>
                  <span>Jump to Risks</span>
                  <div className="nav-count">{analysis.risks?.length || 0}</div>
                </button>
                <button 
                  className="nav-btn"
                  onClick={() => {
                    const allTermsExplanation = `Here's a comprehensive overview: This document contains ${analysis.keyTerms?.length || 0} key terms and ${analysis.risks?.length || 0} identified risks. The overall risk level is ${analysis.riskLevel}. ${analysis.summary}`;
                    onVoiceRequest?.(allTermsExplanation, 'overview');
                  }}
                  disabled={isVoiceSpeaking}
                >
                  <i className="fas fa-microphone"></i>
                  <span>Full Overview</span>
                  <i className="fas fa-volume-up"></i>
                </button>
              </div>
            </div>

            {/* Document Metadata */}
            <div className="document-metadata">
              <h4 className="section-title">
                <i className="fas fa-info-circle"></i>
                Document Details
              </h4>
              <div className="metadata-grid">
                <div className="metadata-item">
                  <span className="metadata-label">File Name:</span>
                  <span className="metadata-value">{analysis.fileName || 'Unknown'}</span>
                </div>
                <div className="metadata-item">
                  <span className="metadata-label">File Size:</span>
                  <span className="metadata-value">{analysis.fileSize || 'Unknown'}</span>
                </div>
                <div className="metadata-item">
                  <span className="metadata-label">Analyzed:</span>
                  <span className="metadata-value">{analysis.uploadDate || 'Just now'}</span>
                </div>
                <div className="metadata-item">
                  <span className="metadata-label">Risk Level:</span>
                  <span 
                    className="metadata-value risk-level"
                    style={{ 
                      color: analysis.riskLevel === 'High' || analysis.riskLevel === 'Critical' ? '#e74c3c' : 
                             analysis.riskLevel === 'Medium' ? '#f39c12' : '#2ecc71' 
                    }}
                  >
                    {analysis.riskLevel || 'Medium'}
                  </span>
                </div>
              </div>
            </div>

            {/* Sidebar Footer */}
            <div className="sidebar-footer">
              <div className="footer-actions">
                <button className="footer-btn">
                  <i className="fas fa-download"></i>
                  Export Report
                </button>
                <button className="footer-btn">
                  <i className="fas fa-share-alt"></i>
                  Share Analysis
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="no-analysis">
            <div className="no-analysis-icon">
              <i className="fas fa-file-upload"></i>
            </div>
            <h3>No Document Analyzed</h3>
            <p>Upload a legal document to see resources and risk analysis here.</p>
          </div>
        )}
      </div>
    </>
  );
};

export default LegalSidebar;