import React from 'react';
import './VoiceWaveAnimation.css';

const VoiceWaveAnimation = ({ 
  isActive = false, 
  intensity = 'medium', 
  type = 'idle' 
}) => {
  if (!isActive) return null;

  const getWaveClass = () => {
    return `voice-waves ${type} intensity-${intensity}`;
  };

  return (
    <div className={getWaveClass()}>
      {/* Outer Wave Rings */}
      <div className="wave-ring wave-1"></div>
      <div className="wave-ring wave-2"></div>
      <div className="wave-ring wave-3"></div>
      <div className="wave-ring wave-4"></div>
      <div className="wave-ring wave-5"></div>
      
      {/* Particle Effects for Speaking */}
      {type === 'speaking' && (
        <div className="speaking-particles">
          <div className="particle particle-1"></div>
          <div className="particle particle-2"></div>
          <div className="particle particle-3"></div>
          <div className="particle particle-4"></div>
          <div className="particle particle-5"></div>
          <div className="particle particle-6"></div>
          <div className="particle particle-7"></div>
          <div className="particle particle-8"></div>
        </div>
      )}
      
      {/* Energy Orbs for Listening */}
      {type === 'listening' && (
        <div className="listening-orbs">
          <div className="orb orb-1"></div>
          <div className="orb orb-2"></div>
          <div className="orb orb-3"></div>
        </div>
      )}
      
      {/* Background Glow */}
      <div className="wave-glow"></div>
    </div>
  );
};

export default VoiceWaveAnimation;