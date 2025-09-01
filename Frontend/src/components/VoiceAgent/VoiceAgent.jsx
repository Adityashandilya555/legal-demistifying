import React from 'react';
import VoiceWaveVisualizer from './VoiceWaveVisualizer';

const VoiceAgent = ({ 
  isListening = false, 
  isSpeaking = false, 
  message = ""
}) => {
  return (
    <VoiceWaveVisualizer
      isListening={isListening}
      isSpeaking={isSpeaking}
      message={message}
    />
  );
};

export default VoiceAgent;