// src/hooks/useGhostMetrics.js
import { useState, useEffect, useRef } from 'react';

export const useGhostMetrics = (currentQuestionId) => {
  const [metrics, setMetrics] = useState({});
  const hoverStartTime = useRef(null);
  
  // Track Focus (Tab Switching)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        const timestamp = new Date().toISOString();
        console.warn(`[FOCUS LOST] User switched tabs at ${timestamp}`);
        
        setMetrics(prev => ({
          ...prev,
          [currentQuestionId]: {
            ...prev[currentQuestionId],
            focus_lost_count: (prev[currentQuestionId]?.focus_lost_count || 0) + 1
          }
        }));
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [currentQuestionId]);

  // Track Hover Hesitation
  const handleOptionHover = (optionId, isEnter) => {
    if (isEnter) {
      hoverStartTime.current = Date.now();
    } else {
      if (hoverStartTime.current) {
        const duration = Date.now() - hoverStartTime.current;
        // Only log significant hesitation (>300ms)
        if (duration > 300) {
          setMetrics(prev => ({
            ...prev,
            [currentQuestionId]: {
              ...prev[currentQuestionId],
              hesitations: [
                ...(prev[currentQuestionId]?.hesitations || []),
                { optionId, duration }
              ]
            }
          }));
        }
        hoverStartTime.current = null;
      }
    }
  };

  return { metrics, handleOptionHover };
};