"use client";

import React, { useState, useRef, useEffect } from "react";
import { Sparkles, X, Send, CornerDownLeft, Bot, User as UserIcon } from "lucide-react";
import { useSidebar } from "./sidebar-context";
import { isInventoryRelease } from "./release";

interface ChatMessage {
  id: string;
  sender: "ned" | "user";
  text: string;
  timestamp: Date;
}

export function NedSidebar() {
  const { isNedOpen, closeNed } = useSidebar();
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "1",
      sender: "ned",
      text: "Hi, I'm Ned, your AI assistant! How can I help you manage your CRM dashboard, analyze opportunities, or draft correspondence today?",
      timestamp: new Date(),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  if (isInventoryRelease || !isNedOpen) return null;

  const handleSendMessage = (text: string) => {
    if (!text.trim()) return;

    // Add user message
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: "user",
      text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    // Simulate Ned replying
    setTimeout(() => {
      let replyText = "";
      const cleanedText = text.toLowerCase().trim();

      if (cleanedText.includes("summarize") || cleanedText.includes("leads")) {
        replyText = "Here is an executive summary of your Leads:\n\n1. **Yaman Jain** (Trade Talks With Yaman) is marked as a High-Priority Lead with a score of 50. Status is **New**.\n2. **Viraj Mali** (Balaji Hi Tech Garments) has a score of 50 and is already **Converted**.\n\nWould you like me to draft an introductory email to Yaman Jain?";
      } else if (cleanedText.includes("draft") || cleanedText.includes("email") || cleanedText.includes("yaman")) {
        replyText = "Here is a draft follow-up email for **Yaman Jain**:\n\n**Subject:** Following up on our discussion - NetGarage ERP\n\nHi Yaman,\n\nI hope you're having a great day. I wanted to follow up on our recent conversation and see if you had any questions regarding the pricing tiers we discussed for the NetGarage Enterprise Suite.\n\nLet me know when you have a few minutes to connect.\n\nBest regards,\n[Your Name]";
      } else if (cleanedText.includes("pipeline") || cleanedText.includes("forecast") || cleanedText.includes("revenue")) {
        replyText = "Based on the Sales Dashboard summary:\n\n- **Total Pipeline Value**: $1,250,000 across active open deals.\n- **Weighted Forecast**: $750,000 (probability expectation).\n- **Closed Won Revenue**: $450,000 from finalized deals.\n- **Win Rate**: 68% conversion ratio.\n\nLet me know if you'd like to look at the forecast breakdowns by pipeline stage.";
      } else {
        replyText = `I have received your request: "${text}". Let me run a workspace audit to compile those details. Please let me know if you would like me to pull reports, fetch contact details, or trigger notifications.`;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: "ned",
          text: replyText,
          timestamp: new Date(),
        },
      ]);
      setIsTyping(false);
    }, 1500);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    const query = inputValue;
    setInputValue("");
    handleSendMessage(query);
  };

  const handleSuggestionClick = (query: string) => {
    handleSendMessage(query);
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 z-40 md:hidden backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={closeNed}
      />

      {/* Sidebar Container */}
      <aside
        className="fixed md:relative top-0 bottom-0 right-0 z-40 flex flex-col h-screen md:h-full w-80 sm:w-90 bg-[var(--canvas-header)] border-l md:border border-white/10 text-white transition-all duration-200 ease-in-out select-none shrink-0 md:rounded-2xl md:shadow-lg overflow-hidden animate-in slide-in-from-right duration-200"
      >
        {/* Header */}
        <div className="h-11 flex items-center justify-between px-4 border-b border-white/5 bg-white/[0.02]">
          <div className="flex items-center gap-2">
            <div className="relative w-5 h-5 rounded-full bg-[var(--brand-primary)] flex items-center justify-center border border-white/15">
              <Bot size={11} className="text-white" />
              <span className="absolute bottom-0 right-0 w-1.5 h-1.5 rounded-full bg-emerald-500 ring-1 ring-[var(--canvas-header)]" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold font-sans text-white leading-none">Ned</span>
              <span className="text-[9px] text-white/50 font-medium tracking-tight">AI Copilot</span>
            </div>
          </div>
          <button
            type="button"
            onClick={closeNed}
            className="w-6 h-6 rounded-md hover:bg-white/10 text-white/60 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            title="Close Assistant"
          >
            <X size={14} />
          </button>
        </div>

        {/* Messages Body */}
        <div
          ref={chatContainerRef}
          className="flex-1 overflow-y-auto p-4 space-y-4 font-sans select-text scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent"
        >
          {messages.map((msg) => {
            const isNed = msg.sender === "ned";
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2 max-w-[85%] ${isNed ? "mr-auto" : "ml-auto flex-row-reverse"}`}
              >
                {/* Avatar Icon */}
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 ${
                  isNed ? "bg-white/10 border border-white/15 text-white" : "bg-[var(--brand-primary)] border border-white/20 text-white"
                }`}>
                  {isNed ? <Bot size={11} /> : <UserIcon size={11} />}
                </div>

                {/* Message Bubble */}
                <div className="flex flex-col gap-0.5">
                  <div className={`px-3 py-2 rounded-2xl text-xs whitespace-pre-wrap leading-relaxed ${
                    isNed
                      ? "bg-white/5 border border-white/10 text-white/95"
                      : "bg-white/15 border border-white/20 text-white font-medium"
                  }`}>
                    {msg.text}
                  </div>
                  <span className={`text-[9px] px-1 text-white/40 ${!isNed && "text-right"}`}>
                    {formatTime(msg.timestamp)}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex items-start gap-2 max-w-[85%] mr-auto">
              <div className="w-6 h-6 rounded-full bg-white/10 border border-white/15 flex items-center justify-center shrink-0 mt-0.5">
                <Bot size={11} />
              </div>
              <div className="flex flex-col gap-0.5">
                <div className="px-3 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-white/50 text-xs flex items-center gap-1.5">
                  <span className="font-semibold text-white/70">Ned is thinking</span>
                  <span className="flex gap-0.5 pt-0.5">
                    <span className="w-1 h-1 rounded-full bg-white/50 animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-1 h-1 rounded-full bg-white/50 animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-1 h-1 rounded-full bg-white/50 animate-bounce" style={{ animationDelay: "300ms" }} />
                  </span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggestions Quick Actions Panel */}
        {messages.length === 1 && !isTyping && (
          <div className="px-4 py-2 space-y-1.5 shrink-0 bg-white/[0.01] border-t border-white/5">
            <span className="text-[10px] font-bold text-white/40 uppercase tracking-wider font-mono">Suggested Actions</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleSuggestionClick("Summarize active leads")}
                className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-white/80 hover:text-white text-left transition-all cursor-pointer truncate max-w-full font-medium"
              >
                📊 Summarize active leads
              </button>
              <button
                type="button"
                onClick={() => handleSuggestionClick("Draft follow-up email to Yaman Jain")}
                className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-white/80 hover:text-white text-left transition-all cursor-pointer truncate max-w-full font-medium"
              >
                ✉️ Draft email to Yaman Jain
              </button>
              <button
                type="button"
                onClick={() => handleSuggestionClick("Analyze sales pipeline")}
                className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-white/80 hover:text-white text-left transition-all cursor-pointer truncate max-w-full font-medium"
              >
                📈 Analyze sales pipeline
              </button>
            </div>
          </div>
        )}

        {/* Input Form */}
        <div className="p-3 border-t border-white/5 bg-white/[0.02] shrink-0">
          <form onSubmit={handleFormSubmit} className="relative flex items-center">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask Ned anything..."
              className="w-full h-9 pl-3 pr-10 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-white/40 focus:outline-none focus:bg-white/10 focus:border-white/20 transition-all font-sans"
              disabled={isTyping}
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isTyping}
              className={`absolute right-1 w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
                inputValue.trim() && !isTyping
                  ? "bg-white text-[var(--canvas-header)] hover:scale-102 active:scale-98 cursor-pointer"
                  : "bg-white/5 text-white/30"
              }`}
            >
              <Send size={12} />
            </button>
          </form>
          <div className="flex items-center justify-between mt-2 px-1 text-[9px] text-white/30 font-medium">
            <span>Powered by NetGarage Intelligence</span>
            <span className="flex items-center gap-1">
              <span>Press Enter</span>
              <CornerDownLeft size={8} />
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
