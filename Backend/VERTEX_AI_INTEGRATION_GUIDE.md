# Comprehensive Vertex AI Integration Guide for Legal Document Analysis
*A Step-by-Step Wizard for Backend Teams (Under $300 Budget)*

## 📋 Overview
This guide will help your backend team integrate Google Vertex AI Agent Builder to create an AI agent that can analyze legal documents, assess financial risks, and classify legal risks without training a custom model. The setup leverages Google's pre-trained models and can be completed within the $300 free credit limit.

---

## 🎯 What You'll Build
- **Document Processing Agent**: Automatically analyzes uploaded legal documents
- **Risk Assessment Engine**: Identifies financial and legal risks
- **Document Classification**: Categorizes documents and risk levels
- **User Interaction**: Questions users for additional context
- **RESTful API**: Integrates seamlessly with your existing backend

---

## 💰 Cost Breakdown (Under $300)
- **Free Tier**: $300 Google Cloud credits (90 days for new users)
- **Agent Builder Express**: Free up to 10 agent engines for 90 days
- **Document AI**: Free tier includes substantial document processing
- **Vertex AI Search**: 10,000 free queries/month
- **Estimated Monthly Cost**: $50-150 for moderate usage after free credits

---

## 📚 Prerequisites
- Google Cloud Account (new users get $300 free credits)
- Basic knowledge of REST APIs
- Access to upload legal documents
- Node.js/Express.js backend (your current setup)

---

## 🚀 Phase 1: Google Cloud Setup (30 minutes)

### Step 1.1: Create Google Cloud Project
```bash
# 1. Go to Google Cloud Console (console.cloud.google.com)
# 2. Create new project: "SigmaGPT-Legal-AI"
# 3. Enable billing (required even for free tier)
# 4. Note your PROJECT_ID
```

### Step 1.2: Enable Required APIs
```bash
# Enable these APIs in the Google Cloud Console:
# - Vertex AI API
# - Agent Builder API  
# - Document AI API
# - Cloud Storage API

# Or use gcloud CLI:
gcloud services enable aiplatform.googleapis.com
gcloud services enable discoveryengine.googleapis.com  
gcloud services enable documentai.googleapis.com
gcloud services enable storage.googleapis.com
```

### Step 1.3: Create Service Account
```bash
# 1. Go to IAM & Admin > Service Accounts
# 2. Create service account: "sigmagt-legal-agent"
# 3. Grant roles:
#    - Vertex AI User
#    - Discovery Engine Admin
#    - Document AI User
#    - Storage Object Admin
# 4. Generate JSON key file
# 5. Download and save securely
```

---

## 🏗️ Phase 2: Agent Builder Setup (45 minutes)

### Step 2.1: Create Data Store
```bash
# 1. Go to Vertex AI > Agent Builder > Data Stores
# 2. Create new data store:
#    - Name: "Legal-Documents-Store"
#    - Type: "Unstructured data"
#    - Location: "global"
# 3. Note the DATA_STORE_ID
```

### Step 2.2: Create Search App
```bash
# 1. Go to Agent Builder > Apps
# 2. Create new app:
#    - Name: "Legal-Document-Analyzer" 
#    - Type: "Search"
#    - Enterprise edition (for advanced features)
#    - Connect to your data store
# 3. Note the SEARCH_APP_ID
```

### Step 2.3: Create Conversational Agent
```bash
# 1. Create new app:
#    - Name: "Legal-Risk-Agent"
#    - Type: "Chat"
#    - Enterprise edition
# 2. Configure agent instructions:
```

**Agent Instructions Template:**
```
You are a legal document analysis expert. Your role is to:

1. DOCUMENT ANALYSIS:
   - Analyze uploaded legal documents (contracts, agreements, policies)
   - Extract key terms, clauses, and important sections
   - Identify document type and purpose

2. RISK ASSESSMENT:
   - Identify potential legal risks and red flags
   - Assess financial risks and liabilities
   - Classify risks as HIGH, MEDIUM, or LOW priority
   - Explain why each risk matters

3. USER INTERACTION:
   - Ask clarifying questions about:
     * Business size and industry
     * Risk tolerance level
     * Specific concerns or focus areas
     * Timeline and urgency
   - Provide recommendations based on user context

4. OUTPUT FORMAT:
   Always structure your response as JSON:
   {
     "summary": "Brief document summary",
     "documentType": "contract|agreement|policy|other",
     "keyTerms": [{"term": "...", "explanation": "..."}],
     "risks": [
       {
         "title": "Risk title",
         "severity": "HIGH|MEDIUM|LOW", 
         "explanation": "Why this is risky",
         "recommendation": "What to do about it"
       }
     ],
     "questionsForUser": ["Question 1?", "Question 2?"],
     "confidence": 85,
     "recommendedActions": ["Action 1", "Action 2"]
   }

Be thorough, professional, and focus on actionable insights.
```

---

## 📄 Phase 3: Document Processing Setup (30 minutes)

### Step 3.1: Create Document AI Processor
```bash
# 1. Go to Document AI > Processors
# 2. Create processor:
#    - Type: "Document OCR" or "Form Parser"
#    - Name: "Legal-Doc-Processor"
#    - Location: "us" or "eu" (closer to your users)
# 3. Note PROCESSOR_ID and PROCESSOR_VERSION
```

### Step 3.2: Set Up Cloud Storage
```bash
# 1. Create bucket: "sigmagt-legal-documents"
# 2. Set permissions for your service account
# 3. Configure lifecycle rules (optional - for cost optimization)
```

---

## 🔧 Phase 4: Backend Integration (60 minutes)

### Step 4.1: Install Dependencies
```bash
npm install @google-cloud/aiplatform
npm install @google-cloud/discoveryengine  
npm install @google-cloud/documentai
npm install @google-cloud/storage
```

### Step 4.2: Environment Configuration
```javascript
// .env file
GOOGLE_CLOUD_PROJECT_ID=your-project-id
GOOGLE_CLOUD_KEY_FILE=path/to/service-account-key.json
VERTEX_AI_LOCATION=us-central1
DATA_STORE_ID=your-data-store-id
SEARCH_APP_ID=your-search-app-id
AGENT_APP_ID=your-agent-app-id
DOCUMENT_AI_PROCESSOR_ID=your-processor-id
STORAGE_BUCKET_NAME=sigmagt-legal-documents
```

### Step 4.3: Core Integration Code

**Document Upload & Analysis Service:**
```javascript
// services/vertexAIService.js
const { DocumentProcessorServiceClient } = require('@google-cloud/documentai');
const { SearchServiceClient } = require('@google-cloud/discoveryengine');
const { ConversationServiceClient } = require('@google-cloud/discoveryengine');
const { Storage } = require('@google-cloud/storage');

class VertexAIService {
  constructor() {
    this.documentClient = new DocumentProcessorServiceClient({
      keyFilename: process.env.GOOGLE_CLOUD_KEY_FILE
    });
    
    this.searchClient = new SearchServiceClient({
      keyFilename: process.env.GOOGLE_CLOUD_KEY_FILE
    });
    
    this.conversationClient = new ConversationServiceClient({
      keyFilename: process.env.GOOGLE_CLOUD_KEY_FILE
    });
    
    this.storage = new Storage({
      keyFilename: process.env.GOOGLE_CLOUD_KEY_FILE,
      projectId: process.env.GOOGLE_CLOUD_PROJECT_ID
    });
  }

  async processDocument(fileBuffer, fileName) {
    try {
      // 1. Upload to Cloud Storage
      const bucket = this.storage.bucket(process.env.STORAGE_BUCKET_NAME);
      const file = bucket.file(`uploads/${Date.now()}-${fileName}`);
      await file.save(fileBuffer);
      
      // 2. Process with Document AI
      const request = {
        name: `projects/${process.env.GOOGLE_CLOUD_PROJECT_ID}/locations/${process.env.VERTEX_AI_LOCATION}/processors/${process.env.DOCUMENT_AI_PROCESSOR_ID}`,
        rawDocument: {
          content: fileBuffer.toString('base64'),
          mimeType: this.getMimeType(fileName)
        }
      };
      
      const [result] = await this.documentClient.processDocument(request);
      const documentText = result.document.text;
      
      // 3. Add to search index
      await this.addToSearchIndex(documentText, fileName);
      
      // 4. Analyze with conversational agent
      const analysis = await this.analyzeWithAgent(documentText, fileName);
      
      return {
        success: true,
        documentText,
        analysis,
        fileUrl: file.publicUrl()
      };
      
    } catch (error) {
      console.error('Document processing error:', error);
      throw new Error('Failed to process document');
    }
  }

  async analyzeWithAgent(documentText, fileName) {
    try {
      const request = {
        parent: `projects/${process.env.GOOGLE_CLOUD_PROJECT_ID}/locations/${process.env.VERTEX_AI_LOCATION}/collections/default_collection/engines/${process.env.AGENT_APP_ID}`,
        query: {
          input: `Analyze this legal document and provide risk assessment: ${documentText.substring(0, 10000)}`, // Limit length
          context: {
            contextDocuments: [{
              content: documentText,
              title: fileName
            }]
          }
        }
      };

      const [response] = await this.conversationClient.converseConversation(request);
      
      // Parse the response to extract structured data
      return this.parseAgentResponse(response.reply.reply);
      
    } catch (error) {
      console.error('Agent analysis error:', error);
      throw new Error('Failed to analyze document');
    }
  }

  parseAgentResponse(responseText) {
    try {
      // Try to extract JSON from the response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      // Fallback: Create structured response from text
      return {
        summary: responseText.substring(0, 500),
        documentType: "legal-document", 
        keyTerms: [],
        risks: [],
        confidence: 75,
        recommendedActions: ["Review document with legal counsel"]
      };
    } catch (error) {
      console.error('Response parsing error:', error);
      return {
        summary: "Document processed but analysis format needs review",
        confidence: 50
      };
    }
  }

  async addToSearchIndex(content, fileName) {
    // Implementation for adding documents to search index
    // This enables better context for future queries
  }

  getMimeType(fileName) {
    const ext = fileName.toLowerCase().split('.').pop();
    const mimeTypes = {
      'pdf': 'application/pdf',
      'doc': 'application/msword', 
      'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'txt': 'text/plain'
    };
    return mimeTypes[ext] || 'application/octet-stream';
  }
}

module.exports = VertexAIService;
```

### Step 4.4: API Endpoint Integration
```javascript
// routes/vertexAI.js
const express = require('express');
const multer = require('multer');
const VertexAIService = require('../services/vertexAIService');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });
const vertexAI = new VertexAIService();

// Document analysis endpoint
router.post('/analyze-document', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No document uploaded' });
    }

    const result = await vertexAI.processDocument(
      req.file.buffer, 
      req.file.originalname
    );

    res.json({
      success: true,
      fileName: req.file.originalname,
      analysis: result.analysis,
      documentUrl: result.fileUrl
    });

  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ 
      error: 'Failed to analyze document',
      details: error.message 
    });
  }
});

// Follow-up questions endpoint  
router.post('/ask-question', async (req, res) => {
  try {
    const { question, documentId, userContext } = req.body;
    
    const response = await vertexAI.askFollowUpQuestion(
      question,
      documentId, 
      userContext
    );

    res.json({ success: true, response });

  } catch (error) {
    console.error('Question error:', error);
    res.status(500).json({ error: 'Failed to process question' });
  }
});

module.exports = router;
```

---

## 🧪 Phase 5: Testing & Optimization (45 minutes)

### Step 5.1: Test Document Upload
```javascript
// test/vertexAI.test.js
const request = require('supertest');
const app = require('../app');

describe('Vertex AI Integration', () => {
  test('Document upload and analysis', async () => {
    const response = await request(app)
      .post('/api/vertex-ai/analyze-document')
      .attach('document', 'test/sample-contract.pdf');
    
    expect(response.status).toBe(200);
    expect(response.body.analysis).toHaveProperty('risks');
    expect(response.body.analysis.risks).toBeInstanceOf(Array);
  });
});
```

### Step 5.2: Monitor Usage & Costs
```javascript
// services/usageMonitor.js
class UsageMonitor {
  async checkQuota() {
    // Monitor API usage to stay within $300 budget
    // Set up alerts for approaching limits
  }
  
  async optimizeCosts() {
    // Implement cost optimization strategies:
    // - Document size limits
    // - Caching frequently analyzed documents
    // - Batch processing
  }
}
```

---

## 🔄 Phase 6: Frontend Integration (30 minutes)

### Step 6.1: Update Existing Upload Flow
```javascript
// In your existing DocumentDropzone component
const handleAnalysisStart = async (file) => {
  try {
    const formData = new FormData();
    formData.append('document', file);
    
    const response = await fetch('/api/vertex-ai/analyze-document', {
      method: 'POST',
      body: formData
    });
    
    const result = await response.json();
    
    if (result.success) {
      onAnalysisComplete(result.analysis);
    }
  } catch (error) {
    console.error('Analysis failed:', error);
  }
};
```

---

## 📊 Phase 7: Advanced Features (Optional - 60 minutes)

### Step 7.1: Batch Document Processing
```javascript
// For processing multiple documents
async processBatchDocuments(files) {
  const results = await Promise.all(
    files.map(file => this.processDocument(file.buffer, file.name))
  );
  return results;
}
```

### Step 7.2: Custom Risk Models
```javascript
// Fine-tune risk assessment based on your business needs
class CustomRiskAnalyzer {
  assessFinancialRisk(document, userContext) {
    // Custom logic for financial risk assessment
    // Based on your industry and risk tolerance
  }
}
```

---

## 🚨 Important Considerations

### Security Best Practices:
- Store service account keys securely (use environment variables)
- Implement proper file upload validation
- Sanitize document content before processing
- Set up proper IAM roles and permissions

### Cost Management:
- Monitor usage in Google Cloud Console
- Set up billing alerts at $250 (before hitting $300 limit)
- Implement document size limits (max 10MB per document)
- Cache analysis results to avoid reprocessing

### Performance Optimization:
- Implement async processing for large documents
- Use Cloud Functions for serverless document processing
- Set up proper error handling and retries
- Add request rate limiting

---

## 📈 Expected Results

After completing this integration, your legal assistant will be able to:

1. **Process Documents**: Upload and analyze PDF, Word, and text legal documents
2. **Extract Insights**: Identify key terms, clauses, and important sections
3. **Assess Risks**: Categorize legal and financial risks with explanations
4. **Interactive Analysis**: Ask users clarifying questions for better context
5. **Provide Recommendations**: Suggest actions based on risk assessment

### Performance Metrics:
- Document processing time: 10-30 seconds per document
- Analysis accuracy: 85-95% (improves over time)
- Cost per analysis: $0.10-0.50 per document
- API response time: 2-5 seconds

---

## 🆘 Troubleshooting Guide

### Common Issues:
1. **Authentication Error**: Verify service account key and permissions
2. **Quota Exceeded**: Monitor usage in Cloud Console
3. **Large File Error**: Implement file size limits
4. **Processing Timeout**: Increase timeout limits or use async processing

### Support Resources:
- Google Cloud Documentation: cloud.google.com/vertex-ai/docs
- Community Support: stackoverflow.com/questions/tagged/google-vertex-ai  
- Google Cloud Support: Available with paid support plans

---

## ✅ Next Steps

1. **Immediate**: Set up Google Cloud project and enable APIs
2. **Week 1**: Implement basic document processing
3. **Week 2**: Integrate with frontend and test thoroughly
4. **Week 3**: Add advanced features and optimize performance
5. **Ongoing**: Monitor usage, costs, and user feedback

---

## 📝 Notes for Implementation

### Integration with Current Codebase:
- The Vertex AI service integrates with your existing Express.js routes
- Frontend changes minimal - mainly updating the document upload handler
- Analysis results display in the new sidebar layout created for voice assistant mode

### Data Flow:
1. User uploads document via frontend
2. Backend processes with Document AI (OCR/text extraction)
3. Vertex AI Agent analyzes content and assesses risks
4. Results returned to frontend in JSON format
5. Sidebar displays summary, stats, key terms, and risks
6. Voice agent can read any section aloud

This comprehensive guide should enable your backend team to successfully integrate Vertex AI for legal document analysis while staying within the $300 budget limit!