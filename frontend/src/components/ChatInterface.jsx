import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, ChevronUp, ChevronDown, Sparkles, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const ChatInterface = ({ isOpen, onToggle, onSendMessage }) => {
    const [input, setInput] = useState('');
    const [messages, setMessages] = useState([
        { id: 1, text: "Hallo! Ich bin dein KI-Assistent. Du kannst mir Informationen geben oder Dokumente hochladen, und ich helfe dir beim Ausfüllen des Formulars.", sender: 'ai' }
    ]);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isOpen]);

    const handleSend = (e) => {
        e.preventDefault();
        if (!input.trim()) return;

        const userMsg = { id: Date.now(), text: input, sender: 'user' };
        setMessages(prev => [...prev, userMsg]);

        if (onSendMessage) {
            onSendMessage(input);
        }

        // Simulate AI thinking/response for now (optional, can be controlled by parent)
        setTimeout(() => {
            setMessages(prev => [...prev, {
                id: Date.now() + 1,
                text: "Das habe ich verstanden. Ich werde das Formular entsprechend aktualisieren. Gibt es noch weitere Details?",
                sender: 'ai'
            }]);
        }, 1000);

        setInput('');
    };

    return (
        <motion.div
            initial={false}
            animate={{ height: isOpen ? '400px' : '48px' }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className={`flex flex-col border-t border-slate-800 bg-slate-900/95 backdrop-blur-xl shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.5)] z-40 transition-colors ${isOpen ? '' : 'hover:bg-slate-900'}`}
        >
            {/* Header / Toggle Bar */}
            <div
                onClick={onToggle}
                className="h-12 flex items-center justify-between px-6 cursor-pointer border-b border-transparent hover:border-slate-800 transition-colors group"
            >
                <div className="flex items-center gap-3">
                    <div className={`p-1.5 rounded-lg ${isOpen ? 'bg-blue-600/20 text-blue-400' : 'bg-slate-800 text-slate-400 group-hover:text-blue-400 group-hover:bg-blue-600/10'} transition-all`}>
                        <Sparkles size={16} />
                    </div>
                    <span className={`font-bold text-sm tracking-wide ${isOpen ? 'text-slate-200' : 'text-slate-400 group-hover:text-slate-200'} transition-colors`}>
                        KI-Assistent
                    </span>
                    {!isOpen && (
                        <span className="text-xs text-slate-600 ml-2 group-hover:text-slate-500 transition-colors">
                            Klicken zum Öffnen
                        </span>
                    )}
                </div>

                <button className="text-slate-500 hover:text-white transition-colors">
                    {isOpen ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
                </button>
            </div>

            {/* Chat Content */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex-1 flex flex-col overflow-hidden"
                    >
                        {/* Messages Area */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
                            {messages.map((msg) => (
                                <div
                                    key={msg.id}
                                    className={`flex items-start gap-4 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
                                >
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.sender === 'user'
                                            ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
                                            : 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/20'
                                        }`}>
                                        {msg.sender === 'user' ? <User size={14} /> : <Bot size={14} />}
                                    </div>

                                    <div className={`max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed ${msg.sender === 'user'
                                            ? 'bg-slate-800 text-slate-200 rounded-tr-sm'
                                            : 'bg-slate-800/50 border border-slate-700/50 text-slate-300 rounded-tl-sm'
                                        }`}>
                                        {msg.text}
                                    </div>
                                </div>
                            ))}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area */}
                        <div className="p-4 bg-slate-950 border-t border-slate-800">
                            <form onSubmit={handleSend} className="relative flex items-center gap-2">
                                <input
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    placeholder="Beschreiben Sie den Sachverhalt..."
                                    className="w-full bg-slate-900 border border-slate-800 text-slate-200 rounded-xl py-3 pl-4 pr-12 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 placeholder-slate-600 transition-all font-sans text-sm"
                                />
                                <button
                                    type="submit"
                                    disabled={!input.trim()}
                                    className="absolute right-2 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500 disabled:opacity-50 disabled:hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/20"
                                >
                                    <Send size={16} />
                                </button>
                            </form>
                            <div className="text-center mt-2">
                                <p className="text-[10px] text-slate-600">
                                    KI kann Fehler machen. Bitte überprüfen Sie wichtige Informationen im Formular.
                                </p>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

export default ChatInterface;
