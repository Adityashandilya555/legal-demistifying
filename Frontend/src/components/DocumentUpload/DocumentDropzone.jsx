import React, { useCallback, useState } from 'react';
import mammoth from 'mammoth';
import './DocumentDropzone.css';

const DocumentDropzone = ({ 
  onFileUpload,
  isAnalyzing = false 
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [showTextInput, setShowTextInput] = useState(false);
  const [documentText, setDocumentText] = useState('');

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

  // Enhanced file reading with proper parsing for different file types
  const readFileAsText = (file) => {
    return new Promise(async (resolve, reject) => {
      const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
      
      try {
        if (fileExtension === '.txt') {
          // Handle plain text files
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target.result);
          reader.onerror = (e) => reject(e);
          reader.readAsText(file);
        } else if (fileExtension === '.docx') {
          // Handle DOCX files using mammoth
          const arrayBuffer = await file.arrayBuffer();
          const result = await mammoth.extractRawText({ arrayBuffer });
          resolve(result.value);
        } else if (fileExtension === '.doc') {
          // Handle DOC files (try as text, may not work perfectly)
          const reader = new FileReader();
          reader.onload = (e) => {
            const text = e.target.result;
            // Basic cleanup for DOC files read as text
            const cleaned = text.replace(/[^\x20-\x7E\s]/g, ' ').replace(/\s+/g, ' ').trim();
            resolve(cleaned);
          };
          reader.onerror = (e) => reject(e);
          reader.readAsText(file);
        } else if (fileExtension === '.pdf') {
          // For PDF files, show a helpful message since PDF parsing requires more complex setup
          resolve(`[PDF Document: ${file.name}]\n\nNote: This appears to be a PDF file. For best results with PDF analysis, please copy and paste the text content of your document directly, or convert the PDF to a text file first. \n\nIf this is a legal document, you can typically select all text (Ctrl+A/Cmd+A) from your PDF viewer and paste it into a new text document for analysis.`);
        } else {
          // Fallback for other file types
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target.result);
          reader.onerror = (e) => reject(e);
          reader.readAsText(file);
        }
      } catch (error) {
        console.error('File parsing error:', error);
        reject(error);
      }
    });
  };

  // Handle file drop
  const handleDrop = useCallback(async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      const file = files[0];
      
      const allowedTypes = ['.pdf', '.doc', '.docx', '.txt'];
      const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
      
      if (!allowedTypes.includes(fileExtension)) {
        alert('Please upload a legal document in one of these formats: PDF, DOC, DOCX, or TXT. I can help demystify rental agreements, loan contracts, terms of service, employment contracts, and more!');
        return;
      }
      
      // Read file content and pass to parent
      try {
        const documentText = await readFileAsText(file);
        if (documentText && documentText.trim().length > 0) {
          onFileUpload?.(file, documentText);
        } else {
          throw new Error('No readable text content found in the file');
        }
      } catch (error) {
        console.error('Error reading file:', error);
        alert(`Failed to read the file: ${error.message}. Please try converting the document to a plain text file or copying and pasting the content directly.`);
      }
    }
  }, [onFileUpload]);

  // Handle file input change
  const handleFileSelect = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedTypes = ['.pdf', '.doc', '.docx', '.txt'];
      const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
      
      if (!allowedTypes.includes(fileExtension)) {
        alert('Please upload a legal document in one of these formats: PDF, DOC, DOCX, or TXT. I can help demystify rental agreements, loan contracts, terms of service, employment contracts, and more!');
        return;
      }
      
      try {
        const documentText = await readFileAsText(file);
        if (documentText && documentText.trim().length > 0) {
          onFileUpload?.(file, documentText);
        } else {
          throw new Error('No readable text content found in the file');
        }
      } catch (error) {
        console.error('Error reading file:', error);
        alert(`Failed to read the file: ${error.message}. Please try converting the document to a plain text file or copying and pasting the content directly.`);
      }
    }
  }, [onFileUpload]);

  // Handle direct text submission
  const handleTextSubmit = useCallback(() => {
    if (documentText.trim().length > 50) {
      const fakeFile = { name: 'Pasted Document.txt', type: 'text/plain' };
      onFileUpload?.(fakeFile, documentText.trim());
      setDocumentText('');
      setShowTextInput(false);
    } else {
      alert('Please enter at least 50 characters of document text for analysis.');
    }
  }, [documentText, onFileUpload]);

  return (
    <div className="document-dropzone-container">
      <div 
        className={`document-dropzone ${dragActive ? 'drag-active' : ''} ${isAnalyzing ? 'analyzing' : ''}`}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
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

        <div className="upload-content">
          {isAnalyzing ? (
            <>
              <h3>Analyzing Your Legal Document...</h3>
              <p>AI is extracting key clauses and identifying potential risks in your document.</p>
            </>
          ) : (
            <>
              <h3>Upload Your Legal Document</h3>
              <p>Upload any legal document to get a comprehensive risk analysis personalized to your situation.</p>
              <div className="supported-formats">
                <span>📄 Supported: PDF, DOC, DOCX, TXT</span>
              </div>
              <div className="workflow-preview">
                <small>🔍 Analyze Clauses → ❓ Answer Questions → 📊 Get Risk Score</small>
              </div>
            </>
          )}
        </div>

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
              📁 Browse Files
            </label>
            <button 
              className="browse-button text-button"
              onClick={() => setShowTextInput(true)}
            >
              📝 Paste Text
            </button>
          </div>
        )}

        {dragActive && (
          <div className="drag-overlay">
            <div className="drag-content">
              <div className="drag-icon">⚖️</div>
              <p>Release to demystify your legal document</p>
            </div>
          </div>
        )}
      </div>

      {isAnalyzing && (
        <div className="analysis-progress">
          <div className="progress-bar">
            <div className="progress-fill"></div>
          </div>
          <p>Breaking down complex legal language into clear, actionable insights...</p>
        </div>
      )}

      {/* Text Input Modal */}
      {showTextInput && !isAnalyzing && (
        <div className="text-input-modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3>📝 Paste Your Document Text</h3>
              <button 
                className="close-button"
                onClick={() => {
                  setShowTextInput(false);
                  setDocumentText('');
                }}
              >
                ✕
              </button>
            </div>
            <div className="modal-body">
              <p>Copy and paste the text of your legal document below for analysis:</p>
              <textarea
                value={documentText}
                onChange={(e) => setDocumentText(e.target.value)}
                placeholder="Paste your legal document text here... (minimum 50 characters)"
                rows={10}
                className="text-input-area"
              />
              <div className="text-stats">
                Characters: {documentText.length} {documentText.length < 50 && '(minimum 50 required)'}
              </div>
            </div>
            <div className="modal-actions">
              <button 
                className="browse-button secondary"
                onClick={() => {
                  setShowTextInput(false);
                  setDocumentText('');
                }}
              >
                Cancel
              </button>
              <button 
                className="browse-button primary"
                onClick={handleTextSubmit}
                disabled={documentText.trim().length < 50}
              >
                Analyze Document
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentDropzone;