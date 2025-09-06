import express from "express";
import Thread from "../models/Thread.js";
import getGeminiAPIResponse from "../utils/gemini.js";

const router = express.Router();

//test
router.post("/test", async(req, res) => {
    try {
        const thread = new Thread({
            threadId: "abc",
            title: "Testing New Thread2"
        });

        const response = await thread.save();
        res.send(response);
    } catch(err) {
        console.log(err);
        res.status(500).json({error: "Failed to save in DB"});
    }
});

//Get all threads
router.get("/thread", async(req, res) => {
    try {
        const threads = await Thread.find({}).sort({updatedAt: -1});
        //descending order of updatedAt...most recent data on top
        res.json(threads);
    } catch(err) {
        console.log(err);
        res.status(500).json({error: "Failed to fetch threads"});
    }
});

//Get active thread
router.get("/thread/active", async(req, res) => {
    try {
        const activeThread = await Thread.findOne({isActive: true});
        res.json(activeThread);
    } catch(err) {
        console.log(err);
        res.status(500).json({error: "Failed to fetch active thread"});
    }
});

//Set active thread
router.put("/thread/:threadId/activate", async(req, res) => {
    const {threadId} = req.params;
    
    try {
        // First, deactivate all threads
        await Thread.updateMany({}, {isActive: false});
        
        // Then activate the specified thread
        const updatedThread = await Thread.findOneAndUpdate(
            {threadId}, 
            {isActive: true, updatedAt: new Date()}, 
            {new: true}
        );
        
        if(!updatedThread) {
            return res.status(404).json({error: "Thread not found"});
        }
        
        res.json({success: "Thread activated", thread: updatedThread});
    } catch(err) {
        console.log(err);
        res.status(500).json({error: "Failed to activate thread"});
    }
});

router.get("/thread/:threadId", async(req, res) => {
    const {threadId} = req.params;

    try {
        const thread = await Thread.findOne({threadId});

        if(!thread) {
            return res.status(404).json({error: "Thread not found"});
        }

        res.json(thread.messages);
    } catch(err) {
        console.log(err);
        res.status(500).json({error: "Failed to fetch chat"});
    }
});

router.delete("/thread/:threadId", async (req, res) => {
    const {threadId} = req.params;

    try {
        const deletedThread = await Thread.findOneAndDelete({threadId});

        if(!deletedThread) {
            return res.status(404).json({error: "Thread not found"});
        }

        res.status(200).json({success : "Thread deleted successfully"});

    } catch(err) {
        console.log(err);
        res.status(500).json({error: "Failed to delete thread"});
    }
});

router.post("/chat", async(req, res) => {
    const {threadId, message, isLegalMode = false} = req.body;

    console.log('Received chat request:', { threadId, message: message?.substring(0, 50), isLegalMode });

    if(!threadId || !message || message.trim().length === 0) {
        console.error('Missing required fields:', { threadId: !!threadId, message: !!message });
        return res.status(400).json({error: "missing required fields"});
    }

    try {
        let thread = await Thread.findOne({threadId});

        if(!thread) {
            // First, deactivate all existing threads
            await Thread.updateMany({}, {isActive: false});
            
            //create a new thread in Db as active
            const titlePrefix = isLegalMode ? "⚖️ Legal: " : "";
            thread = new Thread({
                threadId,
                title: titlePrefix + message,
                messages: [{role: "user", content: message}],
                isActive: true
            });
        } else {
            // Make sure this thread is active when adding new messages
            await Thread.updateMany({}, {isActive: false});
            thread.isActive = true;
            thread.messages.push({role: "user", content: message});
        }

        const assistantReply = await getGeminiAPIResponse(message, isLegalMode);

        thread.messages.push({role: "assistant", content: assistantReply});
        thread.updatedAt = new Date();

        await thread.save();
        res.json({reply: assistantReply});
    } catch(err) {
        console.log(err);
        if (!res.headersSent) {
            res.status(500).json({error: "something went wrong"});
        }
    }
});

// Step 1: Comprehensive document analysis (using same approach as browser mode)
router.post("/analyze-document", async(req, res) => {
    const { documentText, threadId } = req.body;

    if (!documentText || !documentText.trim()) {
        return res.status(400).json({ error: "Document text is required" });
    }

    try {
        // Enhanced legal document analysis with proper risk identification
        const analysisPrompt = `You are a Legal Risk Assessment AI specializing in identifying financial and legal risks in contracts. Analyze this document with forensic attention to detail.

DOCUMENT TO ANALYZE:
${documentText}

Provide a comprehensive analysis following this structure:

## 📄 DOCUMENT TYPE & OVERVIEW
[Identify document type and primary purpose - be specific]

## 📝 EXECUTIVE SUMMARY
[2-3 sentence summary focusing on main obligations and key terms]

## ⚖️ DETAILED LEGAL CLAUSE ANALYSIS
[Examine EVERY clause for legal and financial implications]

**Clause 1: [Exact Title/Subject]**
- **Legal Text:** [Quote or paraphrase the actual clause]
- **Plain English:** [What this means in simple terms]
- **Risk Level:** [CRITICAL/HIGH/MEDIUM/LOW] 
- **Legal Risk:** [Specific legal dangers this clause creates]
- **Financial Risk:** [Exact financial exposure or cost implications]
- **Enforceability:** [How likely this clause is to be enforced]

[Continue this detailed analysis for ALL clauses - aim for 8-12 clause analyses]

## 💰 COMPREHENSIVE FINANCIAL BREAKDOWN
**Upfront Costs:**
- [List all immediate payments with exact amounts]

**Recurring Obligations:**  
- [Monthly/annual costs with amounts and conditions]

**Conditional Costs:**
- [Penalties, fees, damages that could trigger]

**Worst-Case Financial Scenarios:**
- [Maximum possible financial exposure]

**Financial Risk Assessment:**
- [Overall financial liability and exposure analysis]

## 🚨 CRITICAL LEGAL RISKS IDENTIFIED
[List top 5-7 most dangerous legal risks with specific explanations]

1. **[Risk Name]:** [Detailed explanation of why this is dangerous]
2. **[Risk Name]:** [Detailed explanation of why this is dangerous]
[Continue for all major risks]

## ⚠️ RED FLAGS & WARNING SIGNS
[Specific problematic clauses that should raise immediate concern]

## ✅ PROTECTIVE CLAUSES & BENEFITS
[What protections and benefits does this document provide]

## 🎯 NEGOTIATION POINTS
[Specific clauses that should be negotiated or modified]

---
⚖️ **Legal Disclaimer:** This is detailed legal analysis for informational purposes, not legal advice. Consult a licensed attorney for specific legal matters.`;

        // Use the same Gemini API call as browser mode
        const analysisResult = await getGeminiAPIResponse(analysisPrompt, true);
        
        // Parse the response to extract structured data for frontend display
        const structuredData = parseAnalysisResponse(analysisResult, documentText);
        
        // Save to thread if provided
        if (threadId) {
            let thread = await Thread.findOne({ threadId });
            
            if (!thread) {
                await Thread.updateMany({}, { isActive: false });
                thread = new Thread({
                    threadId,
                    title: `⚖️ ${structuredData.documentType} Analysis`,
                    messages: [
                        { role: "user", content: "Document uploaded for comprehensive legal analysis" },
                        { role: "assistant", content: analysisResult }
                    ],
                    isActive: true,
                    analysisData: structuredData,
                    workflowStep: "summary"
                });
            } else {
                await Thread.updateMany({}, { isActive: false });
                thread.isActive = true;
                thread.analysisData = structuredData;
                thread.workflowStep = "summary";
                thread.messages.push({ role: "user", content: "Document uploaded for analysis" });
                thread.messages.push({ role: "assistant", content: analysisResult });
            }
            
            thread.updatedAt = new Date();
            await thread.save();
        }
        
        res.json({ 
            analysis: structuredData,
            fullAnalysisText: analysisResult,
            success: true,
            threadId: threadId || null,
            step: "summary_complete"
        });
    } catch (error) {
        console.error('Document analysis error:', error);
        res.status(500).json({ error: "Failed to analyze document" });
    }
});

// Enhanced helper function to parse natural language response into structured data
function parseAnalysisResponse(analysisText, originalDocument) {
    const sections = analysisText.split(/##/).map(s => s.trim()).filter(s => s.length > 0);
    
    let documentType = "Legal Document";
    let summary = "Document analysis completed";
    let clauses = [];
    let financialTerms = [];
    let riskAreas = [];
    
    // Enhanced document type extraction with better pattern matching
    const typeSection = sections.find(s => 
        s.toLowerCase().includes('document type') || 
        s.toLowerCase().includes('contract type') ||
        s.toLowerCase().includes('agreement type') ||
        s.toLowerCase().includes('overview')
    );
    if (typeSection) {
        const lines = typeSection.split('\n').filter(l => l.trim());
        for (let line of lines) {
            const cleanLine = line.replace(/[\[\]*]/g, '').trim();
            if (cleanLine && !cleanLine.toLowerCase().includes('document type') && cleanLine.length < 100) {
                documentType = cleanLine;
                break;
            }
        }
    }
    
    // Enhanced summary extraction with multiple fallbacks
    const summarySection = sections.find(s => 
        s.toLowerCase().includes('executive summary') ||
        s.toLowerCase().includes('summary') ||
        s.toLowerCase().includes('overview')
    );
    if (summarySection) {
        const lines = summarySection.split('\n').filter(l => l.trim());
        const summaryLines = lines.filter(line => 
            !line.toLowerCase().includes('summary') && 
            !line.includes('##') && 
            line.trim().length > 20
        );
        if (summaryLines.length > 0) {
            summary = summaryLines.join(' ').replace(/[\[\]*]/g, '').trim();
        }
    }
    
    // Fallback: extract summary from first meaningful paragraph
    if (summary === "Document analysis completed" || summary.length < 50) {
        const firstSection = sections[0];
        if (firstSection) {
            const lines = firstSection.split('\n').filter(l => l.trim());
            const meaningfulLines = lines.filter(line => 
                line.trim().length > 30 && 
                !line.includes('##') &&
                !line.toLowerCase().includes('document type')
            );
            if (meaningfulLines.length > 0) {
                summary = meaningfulLines.slice(0, 3).join(' ').replace(/[\[\]*]/g, '').trim();
            }
        }
    }
    
    // Final fallback: use original document excerpt
    if (summary === "Document analysis completed" || summary.length < 30) {
        const docExcerpt = originalDocument.substring(0, 200).replace(/[\n\r]/g, ' ').trim();
        summary = `This document contains: ${docExcerpt}...`;
    }
    
    // Enhanced clause extraction with improved risk identification
    const clausesSection = sections.find(s => 
        s.toLowerCase().includes('key legal clauses') || 
        s.toLowerCase().includes('clauses identified') ||
        s.toLowerCase().includes('clause analysis') ||
        s.toLowerCase().includes('legal clauses')
    );
    
    if (clausesSection) {
        // Try multiple parsing approaches
        let clauseBlocks = clausesSection.split(/\*\*Clause \d+:/).slice(1);
        
        if (clauseBlocks.length === 0) {
            clauseBlocks = clausesSection.split(/\*\*[^*]+\*\*/).slice(1);
        }
        
        clauses = clauseBlocks.map((block, index) => {
            const lines = block.split('\n').filter(l => l.trim());
            let title = `Legal Clause ${index + 1}`;
            let content = '';
            let riskLevel = 'MEDIUM';
            let riskReason = 'Standard contractual provision';
            
            // Extract title from first meaningful line
            if (lines[0]) {
                title = lines[0].replace(/[\[\]*:]/g, '').trim() || title;
            }
            
            // Extract content and risk information
            lines.forEach(line => {
                const cleanLine = line.trim();
                if (cleanLine.includes('**Legal Text:**') || cleanLine.includes('**Plain English:**')) {
                    const textStart = cleanLine.indexOf(':') + 1;
                    if (textStart > 0) {
                        content = cleanLine.substring(textStart).trim();
                    }
                } else if (cleanLine.includes('**Risk Level:**')) {
                    const riskMatch = cleanLine.match(/(CRITICAL|HIGH|MEDIUM|LOW)/i);
                    if (riskMatch) {
                        riskLevel = riskMatch[1].toUpperCase();
                    }
                } else if (cleanLine.includes('**Legal Risk:**') || cleanLine.includes('**Financial Risk:**')) {
                    const reasonStart = cleanLine.indexOf(':') + 1;
                    if (reasonStart > 0) {
                        riskReason = cleanLine.substring(reasonStart).trim();
                    }
                } else if (!content && cleanLine.length > 15 && !cleanLine.includes('**')) {
                    content = cleanLine;
                }
            });
            
            return {
                clauseId: index + 1,
                title: title,
                content: content || 'Legal provision requiring review',
                riskLevel: riskLevel,
                riskReason: riskReason
            };
        }).filter(clause => clause.title && clause.content);
    }
    
    // Extract financial terms
    const financialSection = sections.find(s => s.toLowerCase().includes('financial obligations') || s.toLowerCase().includes('costs'));
    if (financialSection) {
        const costSections = ['immediate costs:', 'ongoing costs:', 'potential additional costs:', 'hidden financial risks:'];
        
        costSections.forEach(costType => {
            const sectionStart = financialSection.toLowerCase().indexOf(costType);
            if (sectionStart !== -1) {
                const nextSectionStart = costSections.find(otherType => {
                    const idx = financialSection.toLowerCase().indexOf(otherType, sectionStart + 1);
                    return idx > sectionStart ? idx : Infinity;
                });
                
                const sectionText = financialSection.substring(
                    sectionStart + costType.length,
                    nextSectionStart === Infinity ? undefined : nextSectionStart
                );
                
                const items = sectionText.split('\n')
                    .filter(line => line.trim().startsWith('-'))
                    .map(line => line.replace('-', '').trim());
                
                items.forEach((item, index) => {
                    if (item) {
                        financialTerms.push({
                            type: costType.replace(':', '').replace('costs', 'Cost'),
                            amount: 'Variable',
                            frequency: costType.includes('immediate') ? 'One-time' : 
                                     costType.includes('ongoing') ? 'Recurring' : 'As applicable',
                            conditions: item
                        });
                    }
                });
            }
        });
    }
    
    // Extract high-risk areas
    const riskSection = sections.find(s => s.toLowerCase().includes('high-risk areas') || s.toLowerCase().includes('requiring attention'));
    if (riskSection) {
        const riskItems = riskSection.split('\n')
            .filter(line => line.trim().startsWith('-') || line.trim().startsWith('•'))
            .map(line => line.replace(/^[-•]\s*/, '').trim())
            .filter(item => item.length > 0);
        
        riskAreas = riskItems;
    }
    
    return {
        documentType,
        summary,
        clauses,
        financialTerms,
        riskAreas,
        fullAnalysisText: analysisText
    };
}

// Step 2: Generate personalized risk assessment questions
router.post("/generate-questions", async(req, res) => {
    const { threadId } = req.body;

    if (!threadId) {
        return res.status(400).json({ error: "Thread ID is required" });
    }

    try {
        const thread = await Thread.findOne({ threadId });
        if (!thread || !thread.analysisData) {
            return res.status(404).json({ error: "Document analysis not found" });
        }

        const { analysisData } = thread;
        
        // Generate comprehensive financial risk assessment questions
        const questionPrompt = `You are a Financial Risk Assessment AI. Based on the legal document analysis, generate targeted questions to build a complete financial risk profile for this specific user.

DOCUMENT ANALYSIS SUMMARY:
Document Type: ${analysisData.documentType}
Key Legal Risks: ${analysisData.riskAreas ? analysisData.riskAreas.join('; ') : 'Multiple risks identified'}
Financial Obligations: ${analysisData.financialTerms ? analysisData.financialTerms.map(f => f.conditions).join('; ') : 'Various financial commitments'}
Critical Clauses: ${analysisData.clauses ? analysisData.clauses.length : 0} clauses analyzed

Generate 10-12 strategic questions covering these areas:

**FINANCIAL CAPACITY ASSESSMENT (3-4 questions):**
- Current income and stability
- Savings and emergency funds
- Existing financial obligations
- Credit and borrowing capacity

**EXPERIENCE & KNOWLEDGE ASSESSMENT (2-3 questions):**
- Previous experience with similar agreements
- Understanding of key legal terms
- Knowledge of rights and obligations

**SITUATIONAL RISK FACTORS (3-4 questions):**
- Personal circumstances affecting compliance
- Geographic/industry factors
- Timeline and urgency pressures
- Alternative options available

**WORST-CASE SCENARIO PREPAREDNESS (2-3 questions):**
- Ability to handle maximum financial exposure
- Contingency planning
- Risk tolerance and mitigation strategies

Format each question as:

**Question [Number]: [Descriptive Title]**
**Category:** [Financial/Experience/Situational/Scenario]
**Type:** [multiple_choice/text]
**Question:** [Clear, specific question text asking for detailed sentences/explanations]
**Risk Assessment Focus:** [What this reveals about their risk level]
**Options:** [For multiple_choice: Option A, Option B, Option C, Option D]

Make questions specific to the document type and actual risks identified. Ask for detailed responses in complete sentences rather than just numbers or amounts. Focus on understanding the person's situation, experience, and concerns in their own words.`;

        const questionsResult = await getGeminiAPIResponse(questionPrompt, true);
        
        // Parse the natural language response into structured questions
        const parsedQuestions = parseQuestionsResponse(questionsResult);
        
        // Update thread with questions
        thread.questions = parsedQuestions;
        thread.workflowStep = "questions";
        thread.messages.push({ 
            role: "assistant", 
            content: `Based on your document analysis, I've prepared ${parsedQuestions.length} personalized questions to assess your financial risk. Please answer them to get your customized risk assessment.` 
        });
        await thread.save();

        res.json({
            questions: parsedQuestions,
            success: true,
            step: "questions_ready"
        });
    } catch (error) {
        console.error('Question generation error:', error);
        res.status(500).json({ error: "Failed to generate questions" });
    }
});

// Helper function to parse questions response
function parseQuestionsResponse(questionsText) {
    const questionBlocks = questionsText.split(/\*\*Question \d+:/i).slice(1);
    
    return questionBlocks.map((block, index) => {
        const lines = block.split('\n').filter(l => l.trim());
        
        let questionTitle = `Financial Risk Assessment ${index + 1}`;
        let type = 'text';
        let questionText = '';
        let riskContext = 'General Assessment';
        let options = [];
        
        lines.forEach(line => {
            const cleanLine = line.trim();
            
            // Extract question title from first line
            if (index === 0 && !questionTitle.includes('Assessment') && cleanLine.includes('**')) {
                questionTitle = cleanLine.replace(/\*\*/g, '').replace(/\d+:\s*/, '').trim();
            }
            
            // Extract category/context
            if (cleanLine.includes('**Category:**')) {
                riskContext = cleanLine.replace('**Category:**', '').trim();
            } else if (cleanLine.includes('**Risk Assessment Focus:**')) {
                riskContext = cleanLine.replace('**Risk Assessment Focus:**', '').trim();
            }
            
            // Extract question type
            if (cleanLine.includes('**Type:**')) {
                const typeStr = cleanLine.replace('**Type:**', '').trim().toLowerCase();
                if (typeStr.includes('multiple_choice')) type = 'multiple_choice';
                else if (typeStr.includes('number')) type = 'number';
                else if (typeStr.includes('scale')) type = 'multiple_choice';
                else type = 'text';
            } else if (cleanLine.includes('**Question:**')) {
                questionText = cleanLine.replace('**Question:**', '').trim();
            } else if (cleanLine.includes('**Options:**')) {
                const optionsText = cleanLine.replace('**Options:**', '').trim();
                if (optionsText) {
                    // Handle different option formats
                    if (optionsText.includes('Option A')) {
                        options = optionsText.split(/Option [A-D]/).slice(1).map(opt => opt.replace(/[,:]/g, '').trim()).filter(opt => opt.length > 0);
                    } else {
                        options = optionsText.split(',').map(opt => opt.trim()).filter(opt => opt.length > 0);
                    }
                }
            }
            
            // Extract questions that might not have the **Question:** prefix
            if (!questionText && cleanLine && !cleanLine.includes('**') && cleanLine.length > 20 && cleanLine.includes('?')) {
                questionText = cleanLine;
            }
        });
        
        // Generate smart defaults and options for different question types
        if (!questionText) {
            questionText = `Please provide information about your ${riskContext.toLowerCase()} for this risk assessment`;
        }
        
        // Convert number types to text for better sentence responses
        if (type === 'number') {
            type = 'text';
        }
        
        // Generate appropriate options for multiple choice questions if missing
        if (type === 'multiple_choice' && options.length === 0) {
            if (riskContext.toLowerCase().includes('financial') || riskContext.toLowerCase().includes('income')) {
                options = ["Under $50,000/year", "$50,000-$100,000/year", "$100,000-$200,000/year", "Over $200,000/year"];
            } else if (riskContext.toLowerCase().includes('experience')) {
                options = ["No prior experience", "Limited experience", "Moderate experience", "Extensive experience"];
            } else if (riskContext.toLowerCase().includes('risk') || riskContext.toLowerCase().includes('scenario')) {
                options = ["Very comfortable", "Somewhat comfortable", "Somewhat concerned", "Very concerned"];
            } else {
                options = ["Yes", "No", "Uncertain", "Not applicable"];
            }
        }
        
        return {
            id: index + 1,
            title: questionTitle,
            question: questionText,
            type: type,
            options: options,
            riskContext: riskContext
        };
    });
}

// Step 3: Generate comprehensive financial risk assessment
router.post("/calculate-risk", async(req, res) => {
    const { threadId, answers } = req.body;

    if (!threadId || !answers) {
        return res.status(400).json({ error: "Thread ID and answers are required" });
    }

    try {
        const thread = await Thread.findOne({ threadId });
        if (!thread || !thread.analysisData || !thread.questions) {
            return res.status(404).json({ error: "Document analysis or questions not found" });
        }

        const { analysisData, questions } = thread;

        // Create comprehensive risk assessment using natural language like browser mode
        const riskPrompt = `You are a Financial Risk Assessment AI providing personalized legal document risk analysis. Based on the document analysis and user's answers, provide a comprehensive financial risk assessment.

ORIGINAL DOCUMENT ANALYSIS:
Document Type: ${analysisData.documentType}
Summary: ${analysisData.summary}
Key Clauses: ${analysisData.clauses.map(c => `${c.title} (${c.riskLevel} risk): ${c.content}`).join('; ')}
Financial Terms: ${analysisData.financialTerms.map(f => `${f.type}: ${f.conditions}`).join('; ')}
High-Risk Areas: ${analysisData.riskAreas.join('; ')}

USER'S SITUATION:
${questions.map((q, i) => `${q.question}: ${answers[i]}`).join('\n')}

Provide a comprehensive personalized risk assessment with these sections:

## 🎯 OVERALL RISK ASSESSMENT
**Risk Level:** [CRITICAL/HIGH/MEDIUM/LOW]
**Risk Score:** [0-100 scale]
**Overall Assessment:** [One paragraph explaining why this risk level for this specific person]

## 💰 PERSONALIZED FINANCIAL EXPOSURE
**Immediate Financial Requirements:**
- [List upfront costs this person needs to pay]

**Monthly Financial Commitments:**  
- [List ongoing costs based on their income/situation]

**Worst-Case Financial Scenarios:**
- [What could this person lose in bad scenarios]

**Affordability Analysis:**
- [Based on their income, how manageable are these costs]

## 🚨 SPECIFIC RISKS FOR YOUR SITUATION
[For each major risk, explain:]
**Risk [Number]: [Risk Name]**
- **Severity for You:** [HIGH/MEDIUM/LOW]
- **Why This Matters:** [How this specifically affects this person]
- **Potential Cost:** [What this could cost them]
- **What You Can Do:** [Specific mitigation strategies]

## ✅ RECOMMENDATIONS BASED ON YOUR SITUATION
**Immediate Actions:**
- [What they should do before signing]

**Negotiation Points:**
- [What terms they should try to change]

**Protection Strategies:**  
- [How to protect themselves]

**Questions to Ask:**
- [Specific questions for the other party]

## 🚩 RED FLAGS TO ADDRESS
**Critical Issues:**
- [Must-fix problems before signing]

**Warning Signs:**
- [Things to be very careful about]

## 🎯 BOTTOM LINE RECOMMENDATION
**Final Recommendation:** [SIGN / DON'T SIGN / SIGN WITH CONDITIONS / NEGOTIATE FIRST]
**Reasoning:** [Clear explanation of why, specific to their situation]
**Next Steps:** [What they should do immediately]

---
⚖️ **Legal Disclaimer:** This is personalized general legal information, not legal advice. Consult a licensed attorney for specific legal matters.`;

        const riskResult = await getGeminiAPIResponse(riskPrompt, true);
        
        // Parse the natural language response into structured data
        const riskAssessment = parseRiskAssessment(riskResult, answers, questions);
        
        // Update thread with final assessment
        thread.userAnswers = answers;
        thread.riskAssessment = riskAssessment;
        thread.workflowStep = "complete";
        thread.messages.push({
            role: "assistant",
            content: riskResult
        });
        await thread.save();

        res.json({
            riskAssessment,
            fullRiskText: riskResult,
            success: true,
            step: "risk_complete"
        });
    } catch (error) {
        console.error('Risk calculation error:', error);
        res.status(500).json({ error: "Failed to calculate risk" });
    }
});

// Helper function to parse risk assessment response
function parseRiskAssessment(riskText, userAnswers, questions) {
    const sections = riskText.split('##').map(s => s.trim()).filter(s => s.length > 0);
    
    let overallRiskLevel = "MEDIUM";
    let riskScore = 50;
    let overallAssessment = "";
    let financialExposure = {};
    let specificRisks = [];
    let recommendations = [];
    let redFlags = [];
    let bottomLine = "";
    
    // Extract overall risk assessment
    const overallSection = sections.find(s => s.toLowerCase().includes('overall risk assessment'));
    if (overallSection) {
        const riskLevelMatch = overallSection.match(/\*\*Risk Level:\*\*\s*\[(.*?)\]/);
        if (riskLevelMatch) {
            overallRiskLevel = riskLevelMatch[1].trim();
        }
        
        const riskScoreMatch = overallSection.match(/\*\*Risk Score:\*\*\s*\[(\d+)/);
        if (riskScoreMatch) {
            riskScore = parseInt(riskScoreMatch[1]);
        }
        
        const assessmentMatch = overallSection.match(/\*\*Overall Assessment:\*\*\s*\[(.*?)\]/s);
        if (assessmentMatch) {
            overallAssessment = assessmentMatch[1].trim();
        }
    }
    
    // Extract financial exposure
    const financialSection = sections.find(s => s.toLowerCase().includes('personalized financial exposure'));
    if (financialSection) {
        const immediateMatch = financialSection.match(/\*\*Immediate Financial Requirements:\*\*\s*\n(.*?)(?=\*\*|$)/s);
        const monthlyMatch = financialSection.match(/\*\*Monthly Financial Commitments:\*\*\s*\n(.*?)(?=\*\*|$)/s);
        const worstCaseMatch = financialSection.match(/\*\*Worst-Case Financial Scenarios:\*\*\s*\n(.*?)(?=\*\*|$)/s);
        const affordabilityMatch = financialSection.match(/\*\*Affordability Analysis:\*\*\s*\n(.*?)(?=\*\*|$)/s);
        
        financialExposure = {
            immediateOutlay: immediateMatch ? immediateMatch[1].trim() : "Variable",
            monthlyCommitment: monthlyMatch ? monthlyMatch[1].trim() : "As specified in document",
            potentialMaxCost: worstCaseMatch ? worstCaseMatch[1].trim() : "Significant potential costs",
            affordabilityRatio: affordabilityMatch ? affordabilityMatch[1].trim() : "Requires individual assessment"
        };
    }
    
    // Extract specific risks
    const risksSection = sections.find(s => s.toLowerCase().includes('specific risks for your situation'));
    if (risksSection) {
        const riskBlocks = risksSection.split('**Risk ').slice(1);
        specificRisks = riskBlocks.map((block, index) => {
            const lines = block.split('\n').filter(l => l.trim());
            let riskType = `Risk ${index + 1}`;
            let severity = "MEDIUM";
            let explanation = "";
            let mitigation = "";
            
            lines.forEach(line => {
                const cleanLine = line.trim();
                if (cleanLine.includes(':**') && !cleanLine.includes('**')) {
                    riskType = cleanLine.replace(':**', '').trim();
                } else if (cleanLine.includes('**Severity for You:**')) {
                    severity = cleanLine.replace('**Severity for You:**', '').replace(/[\[\]]/g, '').trim();
                } else if (cleanLine.includes('**Why This Matters:**')) {
                    explanation = cleanLine.replace('**Why This Matters:**', '').replace(/[\[\]]/g, '').trim();
                } else if (cleanLine.includes('**What You Can Do:**')) {
                    mitigation = cleanLine.replace('**What You Can Do:**', '').replace(/[\[\]]/g, '').trim();
                }
            });
            
            return {
                riskType,
                severity,
                explanation,
                mitigation
            };
        });
    }
    
    // Extract recommendations
    const recSection = sections.find(s => s.toLowerCase().includes('recommendations based on your situation'));
    if (recSection) {
        const recItems = recSection.split('\n')
            .filter(line => line.trim().startsWith('-'))
            .map(line => line.replace('-', '').trim())
            .filter(item => item.length > 0);
        recommendations = recItems;
    }
    
    // Extract red flags
    const flagsSection = sections.find(s => s.toLowerCase().includes('red flags to address'));
    if (flagsSection) {
        const flagItems = flagsSection.split('\n')
            .filter(line => line.trim().startsWith('-'))
            .map(line => line.replace('-', '').trim())
            .filter(item => item.length > 0);
        redFlags = flagItems;
    }
    
    // Extract bottom line
    const bottomSection = sections.find(s => s.toLowerCase().includes('bottom line recommendation'));
    if (bottomSection) {
        const reasoningMatch = bottomSection.match(/\*\*Reasoning:\*\*\s*\[(.*?)\]/s);
        if (reasoningMatch) {
            bottomLine = reasoningMatch[1].trim();
        }
    }
    
    return {
        overallRiskLevel,
        riskScore,
        overallAssessment,
        financialExposure,
        specificRisks,
        recommendations,
        redFlags,
        bottomLine,
        fullRiskText: riskText
    };
}

// Chat with document context using same API
router.post("/chat-document", async(req, res) => {
    const { threadId, message } = req.body;

    if (!threadId || !message || message.trim().length === 0) {
        return res.status(400).json({ error: "Missing required fields" });
    }

    try {
        let thread = await Thread.findOne({ threadId });

        if (!thread) {
            return res.status(404).json({ error: "Thread not found. Please analyze a document first." });
        }

        // Add context for document-related questions
        const contextualMessage = `You are a Legal Document Demystification AI Assistant. Based on the legal document we just analyzed, please answer this follow-up question: "${message}"

Guidelines for your response:
- Use simple, clear language that anyone can understand
- Avoid legal jargon - if you must use legal terms, explain them immediately
- Focus on practical implications and what it means for the user
- Provide actionable advice and next steps
- Include specific examples or analogies when helpful
- Emphasize user empowerment and informed decision-making
- If relevant, highlight any risks or protections the user should know about

Remember: Your goal is to bridge the gap between complex legal language and practical understanding for everyday people.`;

        thread.messages.push({ role: "user", content: message });

        const assistantReply = await getGeminiAPIResponse(contextualMessage, true);
        
        thread.messages.push({ role: "assistant", content: assistantReply });
        thread.updatedAt = new Date();

        await thread.save();
        res.json({ reply: assistantReply });
    } catch (error) {
        console.error('Document chat error:', error);
        if (!res.headersSent) {
            res.status(500).json({ error: "Failed to process chat message" });
        }
    }
});



export default router;