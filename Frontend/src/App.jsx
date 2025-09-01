import './App.css';
import Sidebar from "./Sidebar.jsx";
import ChatWindow from "./ChatWindow.jsx";
import LegalChatMode from "./LegalChatMode.jsx";
import VoiceAgentDemo from "./components/VoiceAgentDemo.jsx";
import {MyContext} from "./MyContext.jsx";
import { useState, useEffect } from 'react';
import {v1 as uuidv1} from "uuid";

function App() {
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem('currentViewMode') || 'voice-agent';
    } catch (error) {
      return 'voice-agent';
    }
  }); // 'voice-agent', 'chat', or 'legal-chat'

  // Persist view mode changes
  useEffect(() => {
    try {
      localStorage.setItem('currentViewMode', viewMode);
    } catch (error) {
      console.log("Error persisting view mode:", error);
    }
  }, [viewMode]);

  // Only provide context for non-legal modes (for backward compatibility)
  const providerValues = {
    viewMode, 
    setViewMode
  };

  return (
    <div className='app'>
      <MyContext.Provider value={providerValues}>
        {viewMode === 'voice-agent' ? (
          <VoiceAgentDemo />
        ) : viewMode === 'legal-chat' ? (
          <LegalChatMode />
        ) : (
          <>
            <Sidebar></Sidebar>
            <ChatWindow></ChatWindow>
          </>
        )}
        
      </MyContext.Provider>
    </div>
  )
}

export default App
