import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Loader2 } from 'lucide-react';

const QuestionCard = ({ question, currentAnswer, onAnswer, ghostHandler, recordVoice }) => {
  const [selectedOption, setSelectedOption] = useState(null);
  const [explanation, setExplanation] = useState('');
  
  // 🎙️ Speech Recognition State
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const [speechSupported, setSpeechSupported] = useState(true);

  // Load existing answer when question changes
  useEffect(() => {
    setSelectedOption(currentAnswer?.selectedOption || null);
    setExplanation(currentAnswer?.explanation || '');
  }, [question, currentAnswer]);

  // 🎙️ Initialize Web Speech API
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onresult = (event) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        if (finalTranscript) {
          setExplanation(prev => {
            const newText = prev + (prev.endsWith(' ') || prev === '' ? '' : ' ') + finalTranscript;
            // Auto-save the transcribed text
            if (selectedOption) {
              onAnswer({ questionId: question.id, selectedOption, explanation: newText, timestamp: Date.now() });
            }
            return newText;
          });
        }
      };

      recognitionRef.current.onerror = (event) => {
        console.error("Speech Recognition Error:", event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    } else {
      setSpeechSupported(false);
    }
    
    return () => {
      recognitionRef.current?.stop();
    };
  }, [question.id, selectedOption, onAnswer]);

  const toggleVoice = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
        if (recordVoice) recordVoice(); // 🚨 Telemetry: candidate used Voice
      } catch (err) {
        console.error("Failed to start speech recognition:", err);
      }
    }
  };

  // Auto-save on selection
  const handleSelect = (optId) => {
    setSelectedOption(optId);
    onAnswer({
      questionId: question.id,
      selectedOption: optId,
      explanation: explanation,
      timestamp: Date.now()
    });
  };

  const handleExplain = (text) => {
    setExplanation(text);
    if (selectedOption) {
      onAnswer({ questionId: question.id, selectedOption, explanation: text, timestamp: Date.now() });
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="px-8 py-6 border-b border-slate-100 bg-slate-50">
        <span className="text-sm font-bold text-blue-600 uppercase tracking-widest">{question.category}</span>
        <h2 className="text-xl text-slate-800 font-semibold mt-3 leading-relaxed">{question.text}</h2>
      </div>

      <div className="p-8 space-y-3">
        {question.options.map((opt) => (
          <div 
            key={opt.id}
            onMouseEnter={() => ghostHandler && ghostHandler(opt.id, true)} 
            onClick={() => handleSelect(opt.id)}
            className={`flex items-center gap-4 p-5 rounded-lg border-2 cursor-pointer transition-all ${
              selectedOption === opt.id ? 'bg-blue-50 border-blue-600' : 'bg-white border-slate-200 hover:border-blue-200'
            }`}
          >
            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedOption === opt.id ? 'border-blue-600' : 'border-slate-300'}`}>
              {selectedOption === opt.id && <div className="w-2.5 h-2.5 rounded-full bg-blue-600" />}
            </div>
            <span className={`text-base ${selectedOption === opt.id ? 'text-blue-900 font-semibold' : 'text-slate-700'}`}>{opt.text}</span>
          </div>
        ))}

        {question.requires_logic && (
          <div className="mt-6 pt-6 border-t border-slate-100">
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-bold text-slate-700">Provide your calculation/logic:</label>
              
              {speechSupported && (
                <button 
                  onClick={toggleVoice}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${isListening ? 'bg-rose-100 text-rose-700 border border-rose-300 animate-pulse' : 'bg-slate-100 text-slate-600 border border-slate-300 hover:bg-slate-200'}`}
                >
                  {isListening ? <><Loader2 size={14} className="animate-spin"/> Listening...</> : <><Mic size={14} /> Dictate</>}
                </button>
              )}
            </div>

            <textarea
              value={explanation}
              onChange={(e) => handleExplain(e.target.value)}
              className={`w-full bg-slate-50 border rounded-lg p-4 text-slate-800 focus:outline-none focus:ring-2 transition-all ${isListening ? 'border-rose-400 focus:ring-rose-200' : 'border-slate-300 focus:border-blue-600 focus:ring-blue-200 shadow-sm'}`}
              rows="4"
              placeholder={isListening ? "Speak now... audio is being transcribed." : "Explain your approach here or use the Dictate button..."}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default QuestionCard;