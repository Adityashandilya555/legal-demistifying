import React, { useState, useEffect, useRef, memo } from 'react';
import './VoiceWaveVisualizer.css';

const VoiceWaveVisualizer = ({ 
  isListening = false, 
  isSpeaking = false, 
  isProcessing = false,
  message = "",
  isStopped = false // New prop to control stopped state
}) => {
  const [waveIntensity, setWaveIntensity] = useState(0);
  const [currentMessage, setCurrentMessage] = useState('');
  const canvasRef = useRef(null);
  const animationFrameRef = useRef(null);
  const lastFrameTimeRef = useRef(0);
  const [isAnimationStopped, setIsAnimationStopped] = useState(false);
  const waveDataRef = useRef({
    time: 0,
    amplitude: 0,
    frequency: 1,
    particles: []
  });

  // Performance optimization: Reduced FPS during idle state
  const getTargetFPS = (mode) => {
    switch (mode) {
      case 'processing': return 45; // High FPS for processing
      case 'speaking': return 60;   // Full FPS for speaking
      case 'listening': return 30;  // Medium FPS for listening
      default: return 20;           // Low FPS for idle (major optimization)
    }
  };

  useEffect(() => {
    if (isStopped) {
      // Complete stop - no animation
      setIsAnimationStopped(true);
      setWaveIntensity(0);
      setCurrentMessage('Stopped');
      stopWaveAnimation();
    } else if (isProcessing) {
      setIsAnimationStopped(false);
      setWaveIntensity(0.6);
      setCurrentMessage(message || 'Researching legal information...');
      startWaveAnimation('processing');
    } else if (isSpeaking) {
      setIsAnimationStopped(false);
      setWaveIntensity(0.8);
      setCurrentMessage(message);
      startWaveAnimation('speaking');
    } else if (isListening) {
      setIsAnimationStopped(false);
      setWaveIntensity(0.5);
      setCurrentMessage('Listening...');
      startWaveAnimation('listening');
    } else {
      setIsAnimationStopped(false);
      setWaveIntensity(0.2);
      setCurrentMessage(message || 'Ready');
      startWaveAnimation('idle');
    }
  }, [isProcessing, isSpeaking, isListening, message, isStopped]);

  const stopWaveAnimation = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    
    // Clear canvas
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
    }
    
    // Reset wave data
    waveDataRef.current = {
      time: 0,
      amplitude: 0,
      frequency: 1,
      particles: []
    };
  };

  const startWaveAnimation = (mode) => {
    // Don't start animation if stopped
    if (isAnimationStopped) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // Stop any existing animation first
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.offsetWidth * window.devicePixelRatio;
    canvas.height = canvas.offsetHeight * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const centerX = canvas.offsetWidth / 2;
    const centerY = canvas.offsetHeight / 2;

    // Initialize particles for speaking mode
    if (mode === 'speaking' && waveDataRef.current.particles.length === 0) {
      for (let i = 0; i < 50; i++) {
        waveDataRef.current.particles.push({
          x: centerX,
          y: centerY,
          vx: (Math.random() - 0.5) * 4,
          vy: (Math.random() - 0.5) * 4,
          life: 1,
          maxLife: Math.random() * 60 + 30
        });
      }
    }

    const targetFPS = getTargetFPS(mode);
    const frameInterval = 1000 / targetFPS;

    const animate = (currentTime) => {
      // FPS throttling for performance
      if (currentTime - lastFrameTimeRef.current < frameInterval) {
        animationFrameRef.current = requestAnimationFrame(animate);
        return;
      }
      lastFrameTimeRef.current = currentTime;

      ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
      
      // Reduce time increment for idle state (smoother but less frequent updates)
      const timeIncrement = mode === 'idle' ? 0.02 : 0.05;
      waveDataRef.current.time += timeIncrement;

      if (mode === 'speaking') {
        drawSpeakingWaves(ctx, centerX, centerY);
        drawParticles(ctx);
      } else if (mode === 'listening') {
        drawListeningWaves(ctx, centerX, centerY);
      } else if (mode === 'processing') {
        drawProcessingWaves(ctx, centerX, centerY);
      } else {
        drawIdleWaves(ctx, centerX, centerY);
      }

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();
  };

  const drawSpeakingWaves = (ctx, centerX, centerY) => {
    const time = waveDataRef.current.time;
    const maxRadius = Math.min(centerX, centerY) * 1.5;

    // Multiple wave layers for rich effect
    for (let layer = 0; layer < 5; layer++) {
      ctx.beginPath();
      ctx.strokeStyle = `rgba(46, 204, 113, ${0.8 - layer * 0.15})`;
      ctx.lineWidth = 3 - layer * 0.4;

      for (let angle = 0; angle < Math.PI * 2; angle += 0.01) {
        const radius = maxRadius * (0.3 + layer * 0.15) + 
                      Math.sin(time * 2 + layer * 0.5) * 20 +
                      Math.sin(angle * 8 + time * 3) * 15 +
                      Math.sin(angle * 16 + time * 4) * 8;

        const x = centerX + Math.cos(angle) * radius;
        const y = centerY + Math.sin(angle) * radius;

        if (angle === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Central energy burst
    const burstRadius = 30 + Math.sin(time * 4) * 10;
    const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, burstRadius);
    gradient.addColorStop(0, 'rgba(46, 204, 113, 0.8)');
    gradient.addColorStop(0.5, 'rgba(46, 204, 113, 0.4)');
    gradient.addColorStop(1, 'rgba(46, 204, 113, 0)');
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(centerX, centerY, burstRadius, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawListeningWaves = (ctx, centerX, centerY) => {
    const time = waveDataRef.current.time;
    
    // Concentric listening rings
    for (let i = 0; i < 4; i++) {
      const radius = (50 + i * 40) + Math.sin(time * 2 - i * 0.5) * 10;
      ctx.beginPath();
      ctx.strokeStyle = `rgba(52, 152, 219, ${0.6 - i * 0.12})`;
      ctx.lineWidth = 2;
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Pulsing center
    ctx.beginPath();
    ctx.fillStyle = `rgba(52, 152, 219, ${0.3 + Math.sin(time * 3) * 0.2})`;
    ctx.arc(centerX, centerY, 20, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawProcessingWaves = (ctx, centerX, centerY) => {
    const time = waveDataRef.current.time;
    
    // Legal "thinking" waves - slower, more analytical
    for (let i = 0; i < 4; i++) {
      const radius = 60 + i * 35;
      const opacity = 0.6 - i * 0.12;
      
      ctx.beginPath();
      ctx.strokeStyle = `rgba(52, 152, 219, ${opacity})`;
      ctx.lineWidth = 2 - i * 0.3;
      
      const segments = 64;
      for (let j = 0; j < segments; j++) {
        const angle = (j / segments) * Math.PI * 2;
        const wave1 = Math.sin(time * 1.2 + angle * 6 + i * 0.8) * 12;
        const wave2 = Math.sin(time * 0.8 + angle * 3 + i * 0.5) * 8;
        const r = radius + wave1 + wave2;
        const x = centerX + Math.cos(angle) * r;
        const y = centerY + Math.sin(angle) * r;
        
        if (j === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Central processing indicator
    const pulseRadius = 25 + Math.sin(time * 2.5) * 8;
    const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, pulseRadius);
    gradient.addColorStop(0, 'rgba(52, 152, 219, 0.6)');
    gradient.addColorStop(0.7, 'rgba(52, 152, 219, 0.3)');
    gradient.addColorStop(1, 'rgba(52, 152, 219, 0)');
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(centerX, centerY, pulseRadius, 0, Math.PI * 2);
    ctx.fill();

    // Processing dots animation
    for (let i = 0; i < 6; i++) {
      const angle = (time * 2 + i * Math.PI / 3) % (Math.PI * 2);
      const dotRadius = 40;
      const dotX = centerX + Math.cos(angle) * dotRadius;
      const dotY = centerY + Math.sin(angle) * dotRadius;
      const dotSize = 3 + Math.sin(time * 3 + i) * 1;
      
      ctx.beginPath();
      ctx.fillStyle = `rgba(52, 152, 219, ${0.8 - (i * 0.1)})`;
      ctx.arc(dotX, dotY, dotSize, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const drawIdleWaves = (ctx, centerX, centerY) => {
    const time = waveDataRef.current.time;
    
    // Gentle ambient waves
    for (let i = 0; i < 3; i++) {
      const radius = 100 + i * 30;
      const opacity = 0.2 - i * 0.05;
      
      ctx.beginPath();
      ctx.strokeStyle = `rgba(149, 165, 166, ${opacity})`;
      ctx.lineWidth = 1;
      
      for (let angle = 0; angle < Math.PI * 2; angle += 0.02) {
        const r = radius + Math.sin(time * 0.8 + angle * 4 + i) * 8;
        const x = centerX + Math.cos(angle) * r;
        const y = centerY + Math.sin(angle) * r;
        
        if (angle === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.closePath();
      ctx.stroke();
    }
  };

  const drawParticles = (ctx) => {
    const particles = waveDataRef.current.particles;
    
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      
      // Update particle
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      
      // Remove dead particles
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      
      // Draw particle
      const alpha = p.life / p.maxLife;
      ctx.beginPath();
      ctx.fillStyle = `rgba(46, 204, 113, ${alpha * 0.6})`;
      ctx.arc(p.x, p.y, 2 * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Regenerate particles for speaking mode
    if (isSpeaking && particles.length < 30) {
      const centerX = canvasRef.current?.offsetWidth / 2 || 0;
      const centerY = canvasRef.current?.offsetHeight / 2 || 0;
      
      particles.push({
        x: centerX + (Math.random() - 0.5) * 60,
        y: centerY + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
        life: Math.random() * 60 + 30,
        maxLife: Math.random() * 60 + 30
      });
    }
  };

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  const getStatusMessage = () => {
    if (isProcessing && message) {
      return message;
    } else if (isSpeaking && message) {
      return message;
    } else if (isListening) {
      return "I'm listening...";
    } else {
      return message || "Hi! I'm your AI assistant. Ask me anything!";
    }
  };

  return (
    <div className="voice-wave-visualizer">
      <canvas 
        ref={canvasRef}
        className="wave-canvas"
      />
      
      <div className="wave-overlay">
        <div className="status-content">
          <div className={`status-indicator ${isProcessing ? 'processing' : isSpeaking ? 'speaking' : isListening ? 'listening' : 'idle'}`}>
            <div className="indicator-dot"></div>
          </div>
          
          <div className="status-message">
            <h3>{getStatusMessage()}</h3>
            {(isSpeaking || isListening || isProcessing) && (
              <div className="activity-bars">
                <div className="bar"></div>
                <div className="bar"></div>
                <div className="bar"></div>
                <div className="bar"></div>
                <div className="bar"></div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Memoize component to prevent unnecessary re-renders
export default memo(VoiceWaveVisualizer, (prevProps, nextProps) => {
  return (
    prevProps.isListening === nextProps.isListening &&
    prevProps.isSpeaking === nextProps.isSpeaking &&
    prevProps.isProcessing === nextProps.isProcessing &&
    prevProps.message === nextProps.message &&
    prevProps.isStopped === nextProps.isStopped
  );
});