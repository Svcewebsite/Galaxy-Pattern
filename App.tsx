import React, { useState, useCallback } from 'react';
import { ExamType, ChatMessage } from './types';
import { analyzeExamPapers, startChatSession } from './services/geminiService';
import Header from './components/Header';
import ExamSelector from './components/ExamSelector';
import QuestionInputForm from './components/QuestionInputForm';
import AnalysisResult from './components/AnalysisResult';
import LoadingSpinner from './components/LoadingSpinner';
import type { Chat } from '@google/genai';


type View = 'SELECT' | 'INPUT' | 'RESULT';

const App: React.FC = () => {
  const [view, setView] = useState<View>('SELECT');
  const [examType, setExamType] = useState<ExamType | null>(null);
  const [analysisResult, setAnalysisResult] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  
  // Chatbot state
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);


  const handleExamSelect = (type: ExamType) => {
    setExamType(type);
    setView('INPUT');
    setError('');
    setAnalysisResult('');
  };

  const handleAnalyze = useCallback(async (content: string) => {
    if (!examType) return;
    
    if (!content.trim()) {
      setError('Please provide question paper content either by uploading files or manual entry.');
      return;
    }

    setIsLoading(true);
    setError('');
    setAnalysisResult('');
    setChatHistory([]);
    setChatSession(null);

    try {
      const result = await analyzeExamPapers(examType, content);
      setAnalysisResult(result);
      
      const chat = startChatSession(result);
      setChatSession(chat);
      setChatHistory([{
        role: 'model',
        content: "Hi! I'm here to help. Ask me anything about this predicted paper, like explaining a concept from a question or why a topic might be important."
      }]);

      setView('RESULT');
    } catch (e) {
      console.error(e);
      setError('An error occurred during analysis. Please check your API key and try again.');
    } finally {
      setIsLoading(false);
    }
  }, [examType]);

  const handleSendMessage = async (message: string) => {
    if (!chatSession) return;

    const updatedHistory: ChatMessage[] = [...chatHistory, { role: 'user', content: message }];
    setChatHistory(updatedHistory);
    setIsChatLoading(true);

    try {
        const response = await chatSession.sendMessage({ message });
        const modelResponse = response.text;
        setChatHistory([...updatedHistory, { role: 'model', content: modelResponse }]);
    } catch (e) {
        console.error("Chat error:", e);
        setChatHistory([...updatedHistory, { role: 'model', content: "Sorry, I encountered an error. Please try again." }]);
    } finally {
        setIsChatLoading(false);
    }
  };


  const handleBack = () => {
    setView('INPUT');
    setError('');
  };
  
  const handleReset = () => {
    setView('SELECT');
    setExamType(null);
    setAnalysisResult('');
    setError('');
    setIsLoading(false);
    setChatHistory([]);
    setChatSession(null);
  }

  const renderContent = () => {
    if (isLoading) {
      return <LoadingSpinner />;
    }
    switch (view) {
      case 'SELECT':
        return <ExamSelector onSelect={handleExamSelect} />;
      case 'INPUT':
        return examType ? <QuestionInputForm examType={examType} onAnalyze={handleAnalyze} error={error} onReset={handleReset}/> : null;
      case 'RESULT':
        return (
            <AnalysisResult 
                result={analysisResult} 
                onBack={handleBack} 
                onReset={handleReset}
                chatHistory={chatHistory}
                isChatLoading={isChatLoading}
                onSendMessage={handleSendMessage}
            />
        );
      default:
        return <ExamSelector onSelect={handleExamSelect} />;
    }
  };

  return (
    <div className="min-h-screen font-sans flex flex-col items-center p-4 sm:p-6 text-white relative z-10">
      <Header />
      <main className="w-full max-w-7xl mx-auto mt-8 flex-grow flex items-center justify-center">
        {renderContent()}
      </main>
       <footer className="text-center py-6 text-slate-400/80 text-sm">
        <p>The analysis provided may not be accurate, The aim was to provide most probable questions, Kindly recheck the questions.</p>
      </footer>
    </div>
  );
};

export default App;