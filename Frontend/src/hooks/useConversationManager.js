import { useState, useEffect, useCallback } from 'react';
import { v1 as uuidv1 } from 'uuid';

const useConversationManager = () => {
  const [currentConversation, setCurrentConversation] = useState({
    threadId: null,
    messages: [],
    title: '',
    isNew: true
  });
  
  const [allConversations, setAllConversations] = useState([]);
  const [loading, setLoading] = useState(false);

  // Load all conversations on mount (only once)
  useEffect(() => {
    loadAllConversations();
  }, []);

  const loadAllConversations = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:3000/api/thread');
      if (response.ok) {
        const threads = await response.json();
        const legalThreads = threads.filter(thread => 
          thread.title && thread.title.startsWith('⚖️ Legal:')
        );
        
        setAllConversations(legalThreads);
        
        // Set active thread as current if exists
        const activeThread = legalThreads.find(thread => thread.isActive);
        if (activeThread) {
          setCurrentConversation({
            threadId: activeThread.threadId,
            messages: activeThread.messages || [],
            title: activeThread.title,
            isNew: false
          });
        }
      }
    } catch (error) {
      console.error('Error loading conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  // Switch to a conversation (no API call, just state swap)
  const switchToConversation = useCallback((threadId) => {
    console.log('=== SWITCHING TO CONVERSATION ===', threadId);
    
    const conversation = allConversations.find(conv => conv.threadId === threadId);
    if (!conversation) {
      console.error('Conversation not found:', threadId);
      return;
    }

    // Update current conversation
    setCurrentConversation({
      threadId: conversation.threadId,
      messages: conversation.messages || [],
      title: conversation.title,
      isNew: false
    });

    // Mark as active in backend (no waiting)
    fetch(`http://localhost:3000/api/thread/${threadId}/activate`, {
      method: 'PUT'
    }).catch(err => console.error('Error activating thread:', err));

  }, [allConversations]);

  // Create new conversation (no API call initially)
  const createNewConversation = useCallback(() => {
    console.log('=== CREATING NEW CONVERSATION ===');
    
    const newThreadId = uuidv1();
    setCurrentConversation({
      threadId: newThreadId,
      messages: [],
      title: 'New Chat',
      isNew: true
    });
  }, []);

  // Send message (only API call that matters)
  const sendMessage = useCallback(async (message) => {
    if (!message.trim()) return null;

    console.log('=== SENDING MESSAGE ===', message);
    setLoading(true);

    // Ensure we have a threadId
    let activeThreadId = currentConversation.threadId;
    if (!activeThreadId) {
      activeThreadId = uuidv1();
      console.log('Generated new threadId:', activeThreadId);
    }

    // Add user message immediately to UI
    const userMessage = { role: 'user', content: message.trim() };
    setCurrentConversation(prev => ({
      ...prev,
      threadId: activeThreadId,
      messages: [...prev.messages, userMessage],
      isNew: false
    }));

    try {
      const response = await fetch('http://localhost:3000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: message.trim(),
          threadId: activeThreadId,
          isLegalMode: true
        })
      });

      if (response.ok) {
        const result = await response.json();
        const assistantMessage = { role: 'assistant', content: result.reply };

        // Add assistant message to current conversation
        setCurrentConversation(prev => ({
          ...prev,
          messages: [...prev.messages, assistantMessage],
          title: prev.isNew ? `⚖️ Legal: ${message.substring(0, 30)}...` : prev.title
        }));

        // Refresh conversations list to show new/updated conversation
        await loadAllConversations();
        
        return result.reply;
      } else {
        const errorText = await response.text();
        console.error('API Error Response:', errorText);
        throw new Error(`Failed to send message: ${response.status} ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      
      // Add assistant error message to conversation
      const errorMessage = { 
        role: 'assistant', 
        content: `I'm sorry, I'm having trouble connecting to the AI service. Please try again later. (Error: ${error.message})` 
      };
      
      setCurrentConversation(prev => ({
        ...prev,
        messages: [...prev.messages, errorMessage]
      }));
      
      return `I'm sorry, I'm having trouble connecting to the AI service. Please try again later. (Error: ${error.message})`;
    } finally {
      setLoading(false);
    }
  }, [currentConversation.threadId, loadAllConversations]);

  // Delete conversation
  const deleteConversation = useCallback(async (threadId) => {
    console.log('=== DELETING CONVERSATION ===', threadId);
    
    try {
      const response = await fetch(`http://localhost:3000/api/thread/${threadId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        // Remove from local state
        setAllConversations(prev => prev.filter(conv => conv.threadId !== threadId));
        
        // If deleted conversation was current, create new chat
        if (currentConversation.threadId === threadId) {
          createNewConversation();
        }
        
        return true;
      }
    } catch (error) {
      console.error('Error deleting conversation:', error);
    }
    return false;
  }, [currentConversation.threadId, createNewConversation]);

  return {
    currentConversation,
    allConversations: allConversations.filter(conv => conv.threadId !== currentConversation.threadId),
    loading,
    switchToConversation,
    createNewConversation,
    sendMessage,
    deleteConversation
  };
};

export default useConversationManager;