import { useState, useCallback, useRef, useEffect } from 'react';

const useVoiceAgent = () => {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentMessage, setCurrentMessage] = useState('');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  
  const speechSynthesisRef = useRef(null);
  const currentUtteranceRef = useRef(null);

  // Check if speech synthesis is supported and load voices
  useEffect(() => {
    if (!window.speechSynthesis) {
      console.warn('Speech synthesis not supported in this browser');
      setVoiceEnabled(false);
      return;
    }

    // Add global error handler for speech synthesis
    const handleSpeechError = (event) => {
      console.error('Global speech synthesis error:', event);
      setIsSpeaking(false);
      setCurrentMessage('');
    };

    // Listen for uncaught speech errors
    window.addEventListener('unhandledrejection', handleSpeechError);

    // Force load voices (some browsers need this)
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        console.log('Available voices:', voices.map(v => v.name));
      }
    };

    // Load voices immediately if available
    loadVoices();

    // Also listen for voiceschanged event (Chrome needs this)
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    // Cleanup function
    return () => {
      window.removeEventListener('unhandledrejection', handleSpeechError);
    };
  }, []);

  // Stop any ongoing speech
  const stopSpeech = useCallback(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (currentUtteranceRef.current) {
      currentUtteranceRef.current = null;
    }
    setIsSpeaking(false);
    setCurrentMessage('');
  }, []);

  // Speak text using Web Speech API
  const speak = useCallback((text, options = {}) => {
    if (!voiceEnabled || !text) return Promise.resolve();

    return new Promise((resolve) => {
      try {
        // Stop any current speech
        stopSpeech();

        const utterance = new SpeechSynthesisUtterance(text);
        currentUtteranceRef.current = utterance;

        // Configure voice settings
        utterance.rate = options.rate || 0.9;
        utterance.pitch = options.pitch || 1;
        utterance.volume = options.volume || 1.0; // Maximum volume

        // Try to use a clear, professional voice for legal assistant
        const voices = window.speechSynthesis.getVoices();
        
        // Look for high-quality voices in order of preference
        const preferredVoice = voices.find(voice => 
          voice.name.includes('Google') ||
          voice.name.includes('Microsoft') ||
          voice.name.includes('Samantha') ||
          voice.name.includes('Alex') ||
          voice.name.includes('Victoria') ||
          voice.name.includes('Karen') ||
          (voice.lang.includes('en') && voice.localService === false) // Cloud voices tend to be clearer
        );
        
        if (preferredVoice) {
          utterance.voice = preferredVoice;
          console.log('Using voice:', preferredVoice.name);
        } else if (voices.length > 0) {
          // Fallback to first available English voice
          const englishVoice = voices.find(voice => voice.lang.includes('en'));
          if (englishVoice) {
            utterance.voice = englishVoice;
            console.log('Using fallback voice:', englishVoice.name);
          }
        }

        // Event handlers
        utterance.onstart = () => {
          setIsSpeaking(true);
          setCurrentMessage(text);
        };

        utterance.onend = () => {
          setIsSpeaking(false);
          setCurrentMessage('');
          currentUtteranceRef.current = null;
          resolve();
        };

        utterance.onerror = (error) => {
          setIsSpeaking(false);
          setCurrentMessage('');
          currentUtteranceRef.current = null;
          console.error('Speech synthesis error:', error);
          // Don't reject on error - just resolve to prevent uncaught promise rejection
          resolve();
        };

        // Start speaking with additional error handling
        try {
          window.speechSynthesis.speak(utterance);
        } catch (speechError) {
          console.error('Speech synthesis speak error:', speechError);
          setIsSpeaking(false);
          setCurrentMessage('');
          resolve();
        }
      } catch (error) {
        console.error('Error in speak function:', error);
        // Always resolve to prevent uncaught promise rejection
        resolve();
      }
    });
  }, [voiceEnabled, stopSpeech]);

  // Simulate listening state (for UI feedback)
  const startListening = useCallback(() => {
    setIsListening(true);
    
    // Auto-stop listening after 3 seconds (for demo purposes)
    setTimeout(() => {
      setIsListening(false);
    }, 3000);
  }, []);

  // Stop listening
  const stopListening = useCallback(() => {
    setIsListening(false);
  }, []);

  // Toggle voice on/off
  const toggleVoice = useCallback(() => {
    if (isSpeaking) {
      stopSpeech();
    }
    setVoiceEnabled(prev => !prev);
  }, [isSpeaking, stopSpeech]);

  // Get available voices
  const getVoices = useCallback(() => {
    if (!window.speechSynthesis) return [];
    return window.speechSynthesis.getVoices();
  }, []);

  return {
    // State
    isListening,
    isSpeaking,
    currentMessage,
    voiceEnabled,
    
    // Actions
    speak,
    startListening,
    stopListening,
    stopSpeech,
    toggleVoice,
    getVoices,
  };
};

export default useVoiceAgent;