import "./ChatWindow.css";
import Chat from "./Chat.jsx";
import { MyContext } from "./MyContext.jsx";
import { useContext, useState, useEffect } from "react";
import {ScaleLoader} from "react-spinners";

function ChatWindow() {
    const {prompt, setPrompt, reply, setReply, currThreadId, setPrevChats, setNewChat} = useContext(MyContext);
    const [loading, setLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [lastSentMessage, setLastSentMessage] = useState("");

    const getReply = async () => {
        if (!prompt.trim()) return;
        
        setLoading(true);
        setNewChat(false);
        
        // Store the current prompt before clearing
        const currentMessage = prompt.trim();
        setLastSentMessage(currentMessage); // Store for useEffect
        setPrompt(""); // Clear input immediately

        const options = {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message: currentMessage,
                threadId: currThreadId
            })
        };

        try {
            const response = await fetch("http://localhost:3000/api/chat", options);
            const res = await response.json();
            
            if (response.ok && res.reply) {
                setReply(res.reply);
            } else {
                console.error("Error:", res.error || "Unknown error");
                setReply("Sorry, I encountered an error. Please try again.");
            }
        } catch(err) {
            console.error("Network error:", err);
            setReply("Sorry, I'm having trouble connecting. Please try again.");
        }
        
        setLoading(false);
    }

    //Append new chat to prevChats
    useEffect(() => {
        if(lastSentMessage && reply) {
            setPrevChats(prevChats => (
                [...prevChats, {
                    role: "user",
                    content: lastSentMessage
                },{
                    role: "assistant",
                    content: reply
                }]
            ));
            setLastSentMessage(""); // Clear after adding to chat
        }
    }, [lastSentMessage, reply, setPrevChats]);


    const handleProfileClick = () => {
        setIsOpen(!isOpen);
    }

    return (
        <div className="chatWindow">
            <div className="navbar">
                <span>Purpose.AI <i className="fa-solid fa-chevron-down"></i></span>
                <div className="userIconDiv" onClick={handleProfileClick}>
                    <span className="userIcon"><i className="fa-solid fa-user"></i></span>
                </div>
            </div>
            {
                isOpen && 
                <div className="dropDown">
                    <div className="dropDownItem"><i className="fa-solid fa-gear"></i> Settings</div>
                    <div className="dropDownItem"><i className="fa-solid fa-cloud-arrow-up"></i> Upgrade plan</div>
                    <div className="dropDownItem"><i className="fa-solid fa-arrow-right-from-bracket"></i> Log out</div>
                </div>
            }
            <Chat></Chat>

            <ScaleLoader color="#fff" loading={loading}>
            </ScaleLoader>
            
            <div className="chatInput">
                <div className="inputBox">
                    <input 
                        type="text"
                        placeholder="Ask anything"
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && prompt.trim() ? getReply() : null}
                    />
                    <div id="submit" onClick={() => prompt.trim() ? getReply() : null}><i className="fa-solid fa-paper-plane"></i></div>
                </div>
                <p className="info">
                    Purpose.AI can make mistakes. Check important info.
                </p>
            </div>
        </div>
    )
}

export default ChatWindow;