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

    if(!threadId || !message || message.trim().length === 0) {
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




export default router;