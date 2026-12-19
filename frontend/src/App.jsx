import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity, ArrowDown, ArrowUp, Bot, Check, ChevronDown, CircleHelp,
  Command, FileText, Globe2, History, LayoutGrid, Menu, MessageSquare,
  Moon, MoreHorizontal, Paperclip, PanelLeftClose, PanelLeftOpen, Plus,
  Search, Send, Settings, SlidersHorizontal, Sparkles, Sun, Trash2,
  Upload, UserRound, Wrench, X, Brain, Code2, PenLine, FlaskConical
} from "lucide-react";
import { request, uploadFile } from "./services/api";

const starterPrompts = [
  { icon: FlaskConical, title: "Learn something", text: "Explain a complex topic in simple terms." },
  { icon: Code2, title: "Build with code", text: "Help me plan and write a small application." },
  { icon: PenLine, title: "Write anything", text: "Help me draft a clear, professional email." },
  { icon: Globe2, title: "Explore an idea", text: "Compare the advantages and disadvantages of an idea." }
];

function formatTime(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileNav, setMobileNav] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("zelqi-theme") || "dark");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState("Connecting");
  const [aiStatus, setAiStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [agentRunning, setAgentRunning] = useState("");
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [agentTask, setAgentTask] = useState("");
  const [tools, setTools] = useState([]);
  const [agents, setAgents] = useState([]);
  const [memory, setMemory] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [activeView, setActiveView] = useState("chat");
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [memoryDraft, setMemoryDraft] = useState("");
  const [uploadNotice, setUploadNotice] = useState("");
  const [uploading, setUploading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showScroll, setShowScroll] = useState(false);
  const fileRef = useRef(null);
  const inputRef = useRef(null);
  const messagesRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("zelqi-theme", theme);
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  async function refreshMemory() {
    try { setMemory(await request("/memory")); } catch { setMemory([]); }
  }

  useEffect(() => {
    let alive = true;
    let healthTimer;

    async function checkBackend() {
      try {
        await request("/health");
        if (alive) setStatus("Online");
      } catch {
        if (alive) setStatus("Offline");
      }
    }

    checkBackend();
    healthTimer = window.setInterval(checkBackend, 15000);

    request("/ai/status").then(data => alive && setAiStatus(data)).catch(() => {});
    request("/tools").then(data => alive && setTools(Array.isArray(data) ? data : [])).catch(() => {});
    request("/agents").then(data => alive && setAgents(Array.isArray(data) ? data : [])).catch(() => {});
    request("/chat/history").then(data => {
      if (!alive || !Array.isArray(data)) return;
      setMessages(data.map(item => ({ role: item.role === "assistant" ? "assistant" : "user", content: item.content, id: item.id, created_at: item.created_at })));
    }).catch(() => {});
    refreshMemory();

    return () => {
      alive = false;
      window.clearInterval(healthTimer);
    };
  }, []);

  useEffect(() => {
    const node = messagesRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, loading]);

  const filteredMessages = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(item => (item.content || "").toLowerCase().includes(q));
  }, [messages, searchText]);

  async function sendMessage(event) {
    event?.preventDefault();
    const question = message.trim();
    if (!question || loading) return;
    setMessage("");
    setActiveView("chat");
    setMessages(old => [...old, { role: "user", content: question, local: true }]);
    setLoading(true);
    try {
      const result = await request("/chat", { method: "POST", body: JSON.stringify({ message: question }) });
      setMessages(old => [...old, { role: "assistant", content: result.response || "The assistant returned an empty response." }]);
    } catch (error) {
      setMessages(old => [...old, { role: "system", content: `I couldn't reach the AI service. ${error.message}` }]);
    } finally { setLoading(false); inputRef.current?.focus(); }
  }

  async function runSelectedAgent(event) {
    event?.preventDefault();
    const agent = selectedAgent;
    const task = agentTask.trim();
    if (!agent || !task || agentRunning) return;
    setAgentRunning(agent.id);
    setUploadNotice("");
    try {
      const result = await request(`/agents/${agent.id}/run`, { method: "POST", body: JSON.stringify({ task }) });
      setMessages(old => [...old, { role: "user", content: `[${agent.name}] ${task}` }, { role: "assistant", content: result.response || "The agent returned an empty response." }]);
      setSelectedAgent(null); setAgentTask(""); navigate("chat");
    } catch (error) { setUploadNotice(`Agent failed: ${error.message}`); }
    finally { setAgentRunning(""); }
  }

  async function startNewChat() {
    // This release uses one shared conversation timeline, so starting over clears that timeline.
    try {
      await request("/chat/history", { method: "DELETE" });
      setMessages([]);
      setMessage("");
      setSearchText("");
      setActiveView("chat");
      setMobileNav(false);
      inputRef.current?.focus();
    } catch (error) {
      setUploadNotice(`Could not clear chat history: ${error.message}`);
    }
  }

  async function handleUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true); setUploadNotice("");
    try {
      const result = await uploadFile(file);
      setUploadNotice(`${result.filename} uploaded successfully.`);
      setMessages(old => [...old, { role: "system", content: `File uploaded: ${result.filename}. The current backend stores the file; it does not yet attach its contents to a chat prompt.` }]);
    } catch (error) { setUploadNotice(error.message); }
    finally { setUploading(false); event.target.value = ""; }
  }

  async function saveMemory(event) {
    event.preventDefault();
    if (!memoryDraft.trim()) return;
    try {
      await request("/memory", { method: "POST", body: JSON.stringify({ content: memoryDraft.trim() }) });
      setMemoryDraft(""); await refreshMemory();
    } catch (error) { setUploadNotice(`Memory could not be saved: ${error.message}`); }
  }

  async function deleteMemory(id) {
    try { await request(`/memory/${id}`, { method: "DELETE" }); await refreshMemory(); }
    catch (error) { setUploadNotice(`Could not delete memory: ${error.message}`); }
  }

  function navigate(view) { setActiveView(view); setMobileNav(false); setMenuOpen(false); }
  const modelLabel = aiStatus?.mode === "local" ? (aiStatus?.runtime === "offline" ? "Ollama offline" : aiStatus?.model_available === false ? `Install · ${aiStatus?.model || "model"}` : `Local · ${aiStatus?.model || "Ollama"}`) : aiStatus?.mode === "live" ? (aiStatus?.model || "Live AI") : aiStatus?.mode === "demonstration" ? "Demo mode" : aiStatus?.provider || "AI service";
  const isEmpty = messages.length === 0;

  return (
    <div className="app-shell" data-theme={theme}>
      {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-expanded" : "sidebar-collapsed"} ${mobileNav ? "mobile-visible" : ""}`}>
        <div className="brand-row">
          <div className="brand-mark"><Sparkles size={19}/></div>
          {sidebarOpen && <div className="brand-copy"><strong>ZELQI</strong><span>AI WORKSPACE</span></div>}
          <button className="icon-button sidebar-collapse" title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"} onClick={() => setSidebarOpen(v => !v)}>{sidebarOpen ? <PanelLeftClose size={18}/> : <PanelLeftOpen size={18}/>}</button>
          <button className="icon-button mobile-close" aria-label="Close navigation" onClick={() => setMobileNav(false)}><X size={19}/></button>
        </div>
        <button className="new-chat-button" onClick={startNewChat} title="Start a new chat"><Plus size={17}/>{sidebarOpen && <span>New chat</span>}</button>
        {sidebarOpen && <div className="sidebar-search"><Search size={15}/><input aria-label="Search conversations" placeholder="Search chats" value={searchText} onChange={e => setSearchText(e.target.value)}/><kbd>⌘ K</kbd></div>}
        <div className="nav-section-label">WORKSPACE</div>
        <nav className="main-nav">
          <button className={activeView === "chat" ? "active" : ""} onClick={() => navigate("chat")} title="Chat"><MessageSquare size={18}/>{sidebarOpen && <span>Chat</span>}</button>
          <button className={activeView === "history" ? "active" : ""} onClick={() => navigate("history")} title="History"><History size={18}/>{sidebarOpen && <span>Chat history</span>}</button>
          <button className={activeView === "agents" ? "active" : ""} onClick={() => navigate("agents")} title="Agents"><Bot size={18}/>{sidebarOpen && <span>AI agents</span>}<span className="nav-count">{agents.length || "—"}</span></button>
          <button className={activeView === "tools" ? "active" : ""} onClick={() => navigate("tools")} title="Tools"><Wrench size={18}/>{sidebarOpen && <span>Tools</span>}</button>
          <button className={activeView === "files" ? "active" : ""} onClick={() => navigate("files")} title="Files"><FileText size={18}/>{sidebarOpen && <span>Files</span>}</button>
          <button className={activeView === "memory" ? "active" : ""} onClick={() => { navigate("memory"); refreshMemory(); }} title="Memory"><Brain size={18}/>{sidebarOpen && <span>Memory</span>}</button>
        </nav>
        {sidebarOpen && <div className="sidebar-bottom">
          <div className="backend-card"><span className={`status-dot ${status === "Online" ? "online" : "offline"}`}/><div><strong>{status === "Online" ? "Backend connected" : status === "Offline" ? "Backend offline" : "Connecting…"}</strong><small>{status === "Online" ? "API service available" : "Check the local API server"}</small></div></div>
          <button className="profile-button" onClick={() => setMenuOpen(v => !v)}><div className="avatar"><UserRound size={17}/></div><div className="profile-copy"><strong>My workspace</strong><small>Personal account</small></div><MoreHorizontal size={18}/></button>
        </div>}
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={20}/></button><div className="breadcrumb">{activeView === "chat" ? "Workspace" : "Workspace"}<span>/</span><strong>{({chat:"New chat",history:"Chat history",agents:"AI agents",tools:"Tools",files:"Files",memory:"Memory"})[activeView]}</strong></div></div>
          <div className="topbar-actions"><span className="model-indicator"><span className="model-dot"/>{modelLabel}</span><button className="icon-button" onClick={() => setTheme(v => v === "dark" ? "light" : "dark")} title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>{theme === "dark" ? <Sun size={18}/> : <Moon size={18}/>}</button><button className="icon-button" onClick={() => setMemoryOpen(true)} title="Preferences"><SlidersHorizontal size={18}/></button></div>
        </header>

        <div className="content-wrap">
          {activeView === "chat" && <>
            <section className={`chat-stage ${isEmpty ? "chat-stage-empty" : ""}`}>
              {isEmpty ? <div className="welcome-block"><div className="welcome-orb"><Sparkles size={25}/></div><div className="eyebrow">YOUR AI, ALL IN ONE PLACE</div><h1>What can I help<br className="mobile-break"/> you with?</h1><p>Ask a question, explore an idea, or get something done.</p><div className="prompt-grid">{starterPrompts.map(({icon: Icon,title,text}) => <button className="prompt-card" key={title} onClick={() => {setMessage(text); inputRef.current?.focus();}}><span className="prompt-icon"><Icon size={18}/></span><strong>{title}</strong><span>{text}</span></button>)}</div></div> : <div className="conversation" ref={messagesRef}>{filteredMessages.map((item,index) => <article className={`chat-message ${item.role}`} key={item.id || `${index}-${item.role}`}><div className="message-avatar">{item.role === "assistant" ? <Sparkles size={16}/> : item.role === "user" ? <UserRound size={16}/> : <Activity size={16}/>}</div><div className="message-body"><div className="message-heading">{item.role === "assistant" ? "ZELQI" : item.role === "user" ? "You" : "Notice"}{item.created_at && <time>{formatTime(item.created_at)}</time>}</div><div className="message-content">{item.content}</div></div></article>)}{loading && <article className="chat-message assistant"><div className="message-avatar"><Sparkles size={16}/></div><div className="message-body"><div className="message-heading">ZELQI</div><div className="thinking"><i/><i/><i/><span>Thinking</span></div></div></article>}{filteredMessages.length === 0 && <div className="no-results">No messages match “{searchText}”.</div>}</div>}
            </section>
            <div className="composer-area"><form className="composer" onSubmit={sendMessage}><textarea ref={inputRef} rows={1} value={message} onChange={e => setMessage(e.target.value)} onKeyDown={e => {if(e.key === "Enter" && !e.shiftKey){e.preventDefault();sendMessage(e);}}} placeholder="Message ZELQI…" aria-label="Message ZELQI"/><div className="composer-toolbar"><div className="composer-tools"><button type="button" className="composer-tool" onClick={() => fileRef.current?.click()} title="Attach a file" disabled={uploading}><Paperclip size={17}/><span>{uploading ? "Uploading…" : "Attach"}</span></button><span className="tool-divider"/><button type="button" className="composer-tool" onClick={() => setMemoryOpen(true)} title="Manage memory"><Brain size={16}/><span>Memory</span></button></div><button className="send-button" type="submit" disabled={!message.trim() || loading} aria-label="Send message"><Send size={16}/></button></div></form><div className="composer-footnote">ZELQI can make mistakes. Check important information.</div>{uploadNotice && <div className="upload-notice" role="status">{uploadNotice}<button onClick={() => setUploadNotice("")} aria-label="Dismiss"><X size={14}/></button></div>}</div>
          </>}

          {activeView === "history" && <section className="page-panel"><div className="page-heading"><div><span className="eyebrow">YOUR WORKSPACE</span><h1>Chat history</h1><p>Search through your saved conversation messages.</p></div><button className="primary-button" onClick={startNewChat}><Plus size={16}/> New chat</button></div><div className="history-search"><Search size={17}/><input value={searchText} onChange={e=>setSearchText(e.target.value)} placeholder="Search messages…"/></div><div className="history-list">{filteredMessages.length ? filteredMessages.map((item,i)=><button className="history-item" key={item.id || i} onClick={()=>navigate("chat")}><span className="history-icon">{item.role === "assistant" ? <Sparkles size={17}/> : <MessageSquare size={17}/>}</span><span className="history-text"><strong>{item.role === "assistant" ? "ZELQI response" : "Your message"}</strong><small>{item.content}</small></span><span className="history-date">{formatTime(item.created_at)}</span></button>) : <div className="empty-state"><History size={27}/><strong>No matching messages</strong><span>Messages will appear here after you chat with ZELQI.</span></div>}</div><p className="subtle-note">Your current backend stores messages in one shared history. Separate chat threads and rename/archive actions require a future backend update.</p></section>}

          {activeView === "agents" && <section className="page-panel"><div className="page-heading"><div><span className="eyebrow">SPECIALIZED ASSISTANTS</span><h1>AI agents</h1><p>Agents currently registered by your backend.</p></div></div><div className="resource-grid">{agents.map((agent,i)=><article className="resource-card" key={agent.id || agent.name || i}><div className="resource-icon"><Bot size={20}/></div><h3>{agent.name || `Agent ${i+1}`}</h3><p>{agent.description || "ZELQI specialized assistant."}</p><span className="resource-status"><span className="status-dot online"/>{agent.status || "Ready"}</span><button className="primary-button" disabled={!!agentRunning} onClick={() => { setSelectedAgent(agent); setAgentTask(""); }}>{agentRunning===agent.id?"Running…":"Run agent"}</button></article>)}</div>{!agents.length && <div className="empty-state"><Bot size={28}/><strong>No agents returned</strong><span>Check that the backend is running and /api/agents is available.</span></div>}</section>}

          {activeView === "tools" && <section className="page-panel"><div className="page-heading"><div><span className="eyebrow">CONNECTED CAPABILITIES</span><h1>Tools</h1><p>Tools exposed by the current backend registry.</p></div></div><div className="resource-grid">{tools.map((tool,i)=><article className="resource-card" key={tool.id || i}><div className="resource-icon"><Wrench size={20}/></div><h3>{tool.name || `Tool ${i+1}`}</h3><p>{tool.description || tool.category || "Backend registered tool."}</p><span className="resource-status"><span className="status-dot online"/>{tool.status || "Registered"}</span></article>)}</div>{!tools.length && <div className="empty-state"><Wrench size={28}/><strong>No tools returned</strong><span>Check the backend /api/tools endpoint.</span></div>}</section>}

          {activeView === "files" && <section className="page-panel"><div className="page-heading"><div><span className="eyebrow">YOUR UPLOADS</span><h1>Files</h1><p>Upload files to the ZELQI backend storage.</p></div><button className="primary-button" onClick={()=>fileRef.current?.click()}><Upload size={16}/> Upload file</button></div><div className="upload-drop" onClick={()=>fileRef.current?.click()} role="button" tabIndex={0} onKeyDown={e=>e.key === "Enter" && fileRef.current?.click()}><div className="upload-icon"><Upload size={22}/></div><strong>Choose a file to upload</strong><span>Files are stored by the backend. Chat-based file reading is not yet connected.</span></div>{uploadNotice && <p className="inline-notice">{uploadNotice}</p>}</section>}

          {activeView === "memory" && <section className="page-panel"><div className="page-heading"><div><span className="eyebrow">PERSONAL CONTEXT</span><h1>Memory</h1><p>Manage information saved in the ZELQI backend.</p></div></div><form className="memory-form" onSubmit={saveMemory}><textarea value={memoryDraft} onChange={e=>setMemoryDraft(e.target.value)} placeholder="Add something ZELQI should remember…" rows={3}/><button className="primary-button" disabled={!memoryDraft.trim()}><Plus size={16}/> Save memory</button></form><div className="memory-list">{memory.map(item=><article className="memory-item" key={item.id}><Brain size={18}/><p>{item.content}</p><button className="icon-button danger" title="Delete memory" onClick={()=>deleteMemory(item.id)}><Trash2 size={16}/></button></article>)}</div>{!memory.length && <div className="empty-state"><Brain size={28}/><strong>No saved memories yet</strong><span>Add a memory above. Only existing IDs can be deleted.</span></div>}</section>}
        </div>
        <footer className="app-footer"><span>© 2026 ZELQI AI</span><span><span className={`status-dot ${status === "Online" ? "online" : "offline"}`}/>{status === "Online" ? "All systems operational" : "API connection unavailable"}</span></footer>
      </main>
      <input ref={fileRef} type="file" hidden onChange={handleUpload}/>{selectedAgent && <div className="modal-backdrop" onClick={() => !agentRunning && setSelectedAgent(null)}><section className="settings-modal agent-task-modal" onClick={e => e.stopPropagation()}><div className="modal-heading"><div><span className="eyebrow">ZELQI SPECIALIZED ASSISTANT</span><h2>{selectedAgent.name}</h2><p className="subtle-note">Describe the task. ZELQI will run it using the currently configured AI model.</p></div><button className="icon-button" disabled={!!agentRunning} onClick={() => setSelectedAgent(null)} aria-label="Close"><X size={18}/></button></div><form onSubmit={runSelectedAgent} className="agent-task-form"><textarea autoFocus rows={5} value={agentTask} onChange={e => setAgentTask(e.target.value)} placeholder={`What should the ${selectedAgent.name} do?`} disabled={!!agentRunning}/><div className="agent-task-actions"><button type="button" className="theme-switch" disabled={!!agentRunning} onClick={() => setSelectedAgent(null)}>Cancel</button><button className="primary-button" type="submit" disabled={!agentTask.trim() || !!agentRunning}>{agentRunning ? "Working…" : "Run task"}</button></div></form></section></div>}{memoryOpen && <div className="modal-backdrop" onClick={()=>setMemoryOpen(false)}><section className="settings-modal" onClick={e=>e.stopPropagation()}><div className="modal-heading"><div><span className="eyebrow">PREFERENCES</span><h2>Workspace settings</h2></div><button className="icon-button" onClick={()=>setMemoryOpen(false)}><X size={18}/></button></div><div className="setting-row"><div><strong>Appearance</strong><small>Choose the workspace theme.</small></div><button className="theme-switch" onClick={()=>setTheme(v=>v === "dark" ? "light" : "dark")}>{theme === "dark" ? <Moon size={16}/> : <Sun size={16}/>} {theme === "dark" ? "Dark" : "Light"}</button></div><div className="setting-row"><div><strong>Backend connection</strong><small>Local API server status.</small></div><span className={`setting-status ${status === "Online" ? "good" : "bad"}`}>{status}</span></div><div className="setting-row"><div><strong>Saved memories</strong><small>{memory.length} memory record(s) currently stored.</small></div><button className="text-button" onClick={()=>{setMemoryOpen(false);navigate("memory");}}>Manage</button></div><p className="subtle-note">{aiStatus?.message || "AI provider status is loading."} Agent execution is available from the AI agents page. Web search and voice are not included in this build.</p></section></div>}
    </div>
  );
}
