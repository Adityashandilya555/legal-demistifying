import React, { useCallback, useState } from 'react';
import './DocumentDropzone.css';

const DocumentDropzone = ({ 
  onFileUpload, 
  onAnalysisStart,
  onAnalysisComplete,
  isAnalyzing = false 
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);

  // Handle drag events
  const handleDragEnter = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  }, []);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  // Simulate document analysis with mock data
  const simulateAnalysis = useCallback(async (file) => {
    onAnalysisStart?.(file);
    
    // Simulate analysis delay
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Mock analysis results
    const mockAnalysis = {
      fileName: file.name,
      fileSize: `${(file.size / 1024).toFixed(1)} KB`,
      uploadDate: new Date().toLocaleDateString(),
      summary: `This ${file.name.includes('contract') ? 'contract' : 'legal document'} contains ${Math.floor(Math.random() * 50) + 10} clauses and ${Math.floor(Math.random() * 20) + 5} key terms. The document appears to be a ${file.name.includes('service') ? 'service agreement' : 'legal agreement'} with standard terms and conditions. There are ${Math.floor(Math.random() * 3) + 1} areas that require your attention.`,
      keyTerms: [
        { 
          id: 1, 
          term: "Force Majeure", 
          definition: "Unforeseeable circumstances that prevent a party from fulfilling a contract, such as natural disasters, wars, or government actions.",
          importance: "high"
        },
        { 
          id: 2, 
          term: "Indemnification", 
          definition: "A contractual obligation of one party to compensate the loss incurred by another party due to the acts of the indemnitor.",
          importance: "medium"
        },
        { 
          id: 3, 
          term: "Liability Cap", 
          definition: "A limit on the amount of damages one party can claim from another party in case of breach of contract.",
          importance: "high"
        },
        { 
          id: 4, 
          term: "Termination Clause", 
          definition: "Conditions under which either party can end the contract before its natural expiration.",
          importance: "medium"
        },
        { 
          id: 5, 
          term: "Governing Law", 
          definition: "The jurisdiction whose laws will be used to interpret and enforce the contract.",
          importance: "low"
        }
      ],
      risks: [
        {
          id: 1,
          level: "Critical",
          category: "Financial",
          title: "Unlimited Liability Exposure",
          description: "The contract contains clauses that could expose you to unlimited financial liability.",
          reasoning: "Section 4.2 states that liability is not capped, meaning you could be responsible for damages without any financial limit. This could result in significant financial exposure if issues arise during contract performance.",
          recommendation: "Negotiate a liability cap or consider additional insurance coverage."
        },
        {
          id: 2,
          level: "High",
          category: "Legal",
          title: "Broad Indemnification Terms",
          description: "You may be required to indemnify the other party for a wide range of potential claims.",
          reasoning: "The indemnification clause in section 6.1 is broadly worded and could require you to defend and pay for claims that aren't directly related to your performance under the contract.",
          recommendation: "Request to narrow the scope of indemnification to only direct breaches of your obligations."
        },
        {
          id: 3,
          level: "Medium",
          category: "Operational",
          title: "Restrictive Termination Terms",
          description: "Limited options for early contract termination could lock you into unfavorable terms.",
          reasoning: "The termination clause requires 90 days notice and payment of early termination fees, which could make it difficult to exit if circumstances change.",
          recommendation: "Negotiate for more flexible termination terms or include specific circumstances that allow for immediate termination."
        }
      ],
      riskLevel: "High",
      confidence: 0.89
    };
    
    onAnalysisComplete?.(mockAnalysis);
  }, [onAnalysisStart, onAnalysisComplete]);

  // Handle file drop
  const handleDrop = useCallback(async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      const file = files[0];
      
      // Check file type
      const allowedTypes = ['.pdf', '.doc', '.docx', '.txt'];
      const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
      
      if (!allowedTypes.includes(fileExtension)) {
        alert('Please upload a legal document (PDF, DOC, DOCX, or TXT)');
        return;
      }
      
      setUploadedFile(file);
      onFileUpload?.(file);
      
      // Start analysis simulation
      await simulateAnalysis(file);
    }
  }, [onFileUpload, simulateAnalysis]);

  // Handle file input change
  const handleFileSelect = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      onFileUpload?.(file);
      await simulateAnalysis(file);
    }
  }, [onFileUpload, simulateAnalysis]);

  return (
    <div className="document-dropzone-container">
      <div 
        className={`document-dropzone ${dragActive ? 'drag-active' : ''} ${isAnalyzing ? 'analyzing' : ''}`}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        {/* Upload Icon */}
        <div className="upload-icon">
          {isAnalyzing ? (
            <div className="analyzing-spinner">
              <div className="spinner"></div>
            </div>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} 
                    d="M7 18h10l-5-5-2 2-3-3zM12 2l3 3h-6l3-3zM3 12h18"/>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} 
                    d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z"/>
            </svg>
          )}
        </div>

        {/* Upload Content */}
        <div className="upload-content">
          {isAnalyzing ? (
            <>
              <h3>Analyzing Document...</h3>
              <p>Our AI is reviewing your legal document for key terms and potential risks.</p>
              {uploadedFile && (
                <div className="file-info">
                  <span className="file-name">{uploadedFile.name}</span>
                  <span className="file-size">({(uploadedFile.size / 1024).toFixed(1)} KB)</span>
                </div>
              )}
            </>
          ) : (
            <>
              <h3>Drop Your Legal Document Here</h3>
              <p>Upload contracts, agreements, or any legal document for AI analysis</p>
              <div className="supported-formats">
                <span>Supported: PDF, DOC, DOCX, TXT</span>
              </div>
            </>
          )}
        </div>

        {/* Browse Button */}
        {!isAnalyzing && (
          <div className="browse-section">
            <input
              type="file"
              id="file-upload"
              accept=".pdf,.doc,.docx,.txt"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
            <label htmlFor="file-upload" className="browse-button">
              Browse Files
            </label>
          </div>
        )}

        {/* Drag Overlay */}
        {dragActive && (
          <div className="drag-overlay">
            <div className="drag-content">
              <div className="drag-icon">📄</div>
              <p>Release to analyze document</p>
            </div>
          </div>
        )}
      </div>

      {/* Analysis Progress */}
      {isAnalyzing && (
        <div className="analysis-progress">
          <div className="progress-bar">
            <div className="progress-fill"></div>
          </div>
          <p>Extracting key terms and identifying potential risks...</p>
        </div>
      )}
    </div>
  );
};

export default DocumentDropzone;