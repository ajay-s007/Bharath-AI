import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Plus, MessageSquare, Sparkles, Send, Paperclip, Mic, Menu, X,
  PanelLeftClose, Trash2, Sun, Moon, ChevronDown, Bot, User,
  Copy, Check, Image as ImageIcon, ArrowUp, Globe2
} from "lucide-react";
import "./styles.css";

const STORAGE_KEY = "bharath-ai-chats-v1";
const makeChat = () => ({
  id: crypto.randomUUID(),
  title: "New chat",
  updatedAt: Date.now(),
  messages: []
});

function App() {
  const [chats, setChats] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  });
  const [activeId, setActiveId] = useState(() => chats[0]?.id || null);
  const [provider, setProvider] = useState("openai");
  const [modelMenu, setModelMenu] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [pendingImage, setPendingImage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dark, setDark] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [listening, setListening] = useState(false);
  const bottomRef = useRef(null);
  const fileRef = useRef(null);
  const inputRef = useRef(null);

  const activeChat = chats.find((chat) => chat.id === activeId) || null;
  const messages = activeChat?.messages || [];

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
  }, [chats]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  function createNewChat() {
    const chat = makeChat();
    setChats((prev) => [chat, ...prev]);
    setActiveId(chat.id);
    setPrompt("");
    setPendingImage(null);
    setError("");
    setSidebarOpen(false);
    inputRef.current?.focus();
  }

  function updateChat(id, updater) {
    setChats((prev) => prev.map((chat) => chat.id === id
      ? { ...updater(chat), updatedAt: Date.now() }
      : chat).sort((a, b) => b.updatedAt - a.updatedAt));
  }

  async function sendMessage(event) {
    event?.preventDefault();
    const text = prompt.trim();
    if ((!text && !pendingImage) || busy) return;

    let chat = activeChat;
    if (!chat) {
      chat = makeChat();
      setChats((prev) => [chat, ...prev]);
      setActiveId(chat.id);
    }

    const userMessage = {
      id: crypto.randomUUID(),
      role: "user",
      text,
      image: pendingImage?.data || null,
      imageName: pendingImage?.name || null
    };
    const nextMessages = [...(chat.messages || []), userMessage];
    const title = chat.messages.length === 0
      ? (text || "Image conversation").slice(0, 38)
      : chat.title;

    updateChat(chat.id, (old) => ({ ...old, title, messages: nextMessages }));
    setPrompt("");
    setPendingImage(null);
    setError("");
    setBusy(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          messages: nextMessages.map(({ role, text, image }) => ({ role, text, image }))
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Something went wrong.");
      const assistantMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        text: data.answer
      };
      updateChat(chat.id, (old) => ({ ...old, messages: [...old.messages, assistantMessage] }));
    } catch (err) {
      setError(err.message || "Unable to connect. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function deleteChat(id, event) {
    event?.stopPropagation();
    const remaining = chats.filter((chat) => chat.id !== id);
    setChats(remaining);
    if (activeId === id) setActiveId(remaining[0]?.id || null);
  }

  function handleImage(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("Please choose an image smaller than 4 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPendingImage({ data: reader.result, name: file.name });
    reader.readAsDataURL(file);
    setError("");
  }

  function startVoice() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Voice input is not supported in this browser. Try Chrome.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "ta-IN";
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => {
      setListening(false);
      setError("Microphone unavailable. Please check browser permission.");
    };
    recognition.onresult = (event) => {
      setPrompt((old) => `${old}${old ? " " : ""}${event.results[0][0].transcript}`);
      inputRef.current?.focus();
    };
    recognition.start();
  }

  async function copyMessage(message) {
    await navigator.clipboard.writeText(message.text || "");
    setCopiedId(message.id);
    setTimeout(() => setCopiedId(null), 1400);
  }

  const hasMessages = messages.length > 0;

  return (
    <div className={`app ${dark ? "dark" : "light"}`}>
      {sidebarOpen && <button className="mobile-scrim" onClick={() => setSidebarOpen(false)} aria-label="Close menu" />}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <div className="brand-mark"><Sparkles size={19} /></div>
          <div className="brand-name">Bharath <span>AI</span></div>
          <button className="icon-btn mobile-only" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar"><X size={19} /></button>
        </div>
        <button className="new-chat-btn" onClick={createNewChat}>
          <Plus size={18} /> <span>New chat</span>
        </button>
        <div className="sidebar-label">YOUR CHATS</div>
        <div className="chat-list">
          {chats.length === 0 && <div className="empty-history">Your conversations will appear here.</div>}
          {chats.map((chat) => (
            <div key={chat.id} className={`chat-item ${chat.id === activeId ? "selected" : ""}`} onClick={() => { setActiveId(chat.id); setSidebarOpen(false); }}>
              <MessageSquare size={16} />
              <span className="chat-title">{chat.title}</span>
              <button className="delete-chat" onClick={(e) => deleteChat(chat.id, e)} aria-label="Delete chat"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="privacy-note"><span className="status-dot" /> Chats saved on this device</div>
          <button className="theme-toggle" onClick={() => setDark(!dark)}>
            {dark ? <Sun size={17} /> : <Moon size={17} />}
            <span>Switch to {dark ? "light" : "dark"} mode</span>
          </button>
          <div className="sidebar-foot">BHARATH AI <span>•</span> YOUR AI SPACE</div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="top-left">
            <button className="icon-btn menu-btn" onClick={() => setSidebarOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
            <div className="mobile-brand"><span className="mini-mark"><Sparkles size={15} /></span> Bharath AI</div>
            <div className="model-wrap">
              <button className="model-select" onClick={() => setModelMenu(!modelMenu)}>
                <span className={`provider-dot ${provider}`} />
                {provider === "openai" ? "ChatGPT" : "Gemini"}
                <ChevronDown size={15} />
              </button>
              {modelMenu && (
                <div className="model-dropdown">
                  <button onClick={() => { setProvider("openai"); setModelMenu(false); }} className={provider === "openai" ? "active" : ""}>
                    <span className="provider-dot openai" /><span><b>ChatGPT</b><small>OpenAI · GPT-4.1 mini</small></span>{provider === "openai" && <Check size={16} />}
                  </button>
                  <button onClick={() => { setProvider("gemini"); setModelMenu(false); }} className={provider === "gemini" ? "active" : ""}>
                    <span className="provider-dot gemini" /><span><b>Gemini</b><small>Google · Gemini 2.5 Flash</small></span>{provider === "gemini" && <Check size={16} />}
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="top-right"><span className="secure-label"><Globe2 size={14} /> Multi-model AI</span></div>
        </header>

        <section className={`conversation ${hasMessages ? "has-messages" : ""}`}>
          {!hasMessages ? (
            <div className="welcome">
              <div className="welcome-orb"><Sparkles size={29} /></div>
              <div className="eyebrow">WELCOME TO YOUR AI SPACE</div>
              <h1>What can I help you <span>with today?</span></h1>
              <p>One place to explore ideas, learn, create and get things done.</p>
              <div className="suggestions">
                {[
                  ["✨", "Explain a complex topic", "Explain artificial intelligence in simple Tamil."],
                  ["💻", "Help me write code", "Create a simple HTML and CSS landing page."],
                  ["🌏", "Explore something new", "Tell me 5 interesting facts about India."],
                  ["📝", "Write something for me", "Write a professional email requesting an internship."]
                ].map(([icon, title, value]) => (
                  <button className="suggestion" key={title} onClick={() => setPrompt(value)}>
                    <span>{icon}</span><b>{title}</b><ArrowUp size={15} />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="messages">
              {messages.map((message) => (
                <article className={`message ${message.role}`} key={message.id}>
                  <div className="avatar">{message.role === "assistant" ? <Sparkles size={16} /> : <User size={16} />}</div>
                  <div className="message-body">
                    <div className="message-author">{message.role === "assistant" ? "Bharath AI" : "You"}</div>
                    {message.image && <img className="attached-image" src={message.image} alt={message.imageName || "Uploaded image"} />}
                    {message.text && <div className="message-text">{message.text}</div>}
                    {message.role === "assistant" && <button className="copy-btn" onClick={() => copyMessage(message)}>{copiedId === message.id ? <Check size={14} /> : <Copy size={14} />}{copiedId === message.id ? "Copied" : "Copy"}</button>}
                  </div>
                </article>
              ))}
              {busy && <div className="typing-row"><div className="avatar ai-avatar"><Sparkles size={16} /></div><div><div className="message-author">Bharath AI</div><div className="typing"><i /><i /><i /></div></div></div>}
              <div ref={bottomRef} />
            </div>
          )}
        </section>

        <div className="composer-area">
          {error && <div className="error-banner"><span>{error}</span><button onClick={() => setError("")}><X size={15} /></button></div>}
          {pendingImage && <div className="image-pending"><img src={pendingImage.data} alt="Upload preview" /><span>{pendingImage.name}</span><button onClick={() => setPendingImage(null)}><X size={15} /></button></div>}
          <form className="composer" onSubmit={sendMessage}>
            <textarea
              ref={inputRef}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(e); } }}
              placeholder="Message Bharath AI..."
              rows={1}
              aria-label="Message Bharath AI"
            />
            <div className="composer-tools">
              <div className="tool-left">
                <button type="button" className="tool-btn" onClick={() => fileRef.current?.click()} title="Upload image"><Paperclip size={18} /><span>Attach</span></button>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => handleImage(e.target.files?.[0])} />
                <button type="button" className={`tool-btn ${listening ? "recording" : ""}`} onClick={startVoice} title="Voice input"><Mic size={17} /><span>{listening ? "Listening" : "Voice"}</span></button>
              </div>
              <button type="submit" className="send-btn" disabled={busy || (!prompt.trim() && !pendingImage)} aria-label="Send message"><Send size={17} /></button>
            </div>
          </form>
          <div className="disclaimer">Bharath AI can make mistakes. Check important information. <span>•</span> Selected: {provider === "openai" ? "ChatGPT" : "Gemini"}</div>
        </div>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);