import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet,
  ActivityIndicator, SafeAreaView, KeyboardAvoidingView, Platform, Modal,
  FlatList
} from "react-native";
import { StatusBar } from "expo-status-bar";
import Markdown from "./Markdown";

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------
// Your computer's LAN IP. The phone and computer must be on the same Wi-Fi and
// the phone must be able to reach this host:port. Change it here or in the
// Settings screen if your computer uses a different address.
const DEFAULT_API_BASE_URL = "http://192.168.1.69:8000";
const API_PATH = "/api";
const REQUEST_TIMEOUT_MS = 15000;

export default function App() {
  // Screens
  const [screen, setScreen] = useState("chat");      // "chat" | "history" | "settings"
  const [menuOpen, setMenuOpen] = useState(false);

  // API
  const [apiBaseUrl, setApiBaseUrl] = useState(DEFAULT_API_BASE_URL);
  const [apiInput, setApiInput] = useState(DEFAULT_API_BASE_URL);
  const [apiToken, setApiToken] = useState("");
  const [apiTokenInput, setApiTokenInput] = useState("");
  const [authRequired, setAuthRequired] = useState(false);
  const [online, setOnline] = useState(null);         // null = not checked yet
  const [statusMessage, setStatusMessage] = useState("Tap Connect to check the backend");

  // Chat
  const [messages, setMessages] = useState([]);
  const [history, setHistory] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [composerFocused, setComposerFocused] = useState(false);
  const [agents, setAgents] = useState([]);
  const [tools, setTools] = useState([]);
  const [memories, setMemories] = useState([]);
  const chatScrollRef = useRef(null);

  const API = `${apiBaseUrl}${API_PATH}`;

  // ---------------------------------------------------------------------------
  // Network helpers (real backend only — no mock responses)
  // ---------------------------------------------------------------------------
  const fetchJson = useCallback(async (path, options = {}) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const headers = { "Content-Type": "application/json", ...options.headers };
    if (apiToken) headers.Authorization = `Bearer ${apiToken}`;
    try {
      const res = await fetch(`${API}${path}`, {
        ...options,
        headers,
        signal: controller.signal,
      });
      let data = null;
      if (res.status !== 204) {
        data = await res.json();
      }
      if (!res.ok) {
        const error = new Error(data && data.detail ? data.detail : `HTTP ${res.status}`);
        error.status = res.status;
        throw error;
      }
      return data;
    } finally {
      clearTimeout(timer);
    }
  }, [API, apiToken]);

  const testConnection = useCallback(async () => {
    setStatusMessage("Checking backend…");
    try {
      await fetchJson("/health");
      setOnline(true);
      setStatusMessage("Backend online");
    } catch (err) {
      setOnline(false);
      setStatusMessage(`Backend unreachable: ${err.message}`);
    }
  }, [fetchJson]);

  const loadHistory = useCallback(async () => {
    try {
      const rows = await fetchJson("/chat/history");
      const list = Array.isArray(rows) ? rows : [];
      setHistory(list);
      setAuthRequired(false);
      setMessages(
        list.map(item => ({
          role: item.role,
          content: item.content,
          id: item.id != null ? item.id : Date.now(),
          created_at: item.created_at,
        }))
      );
    } catch (err) {
      if (err && err.status === 401) {
        setAuthRequired(true);
        setHistory([]);
        return;
      }
      // History being unavailable is not fatal; keep the current chat.
      setHistory([]);
    }
  }, [fetchJson]);

  const send = useCallback(async (text) => {
    const question = (text || "").trim();
    if (!question || loading) return;
    const userMsg = {
      role: "user",
      content: question,
      id: Date.now(),
      created_at: new Date().toISOString(),
    };
    setMessage("");
    setMessages(old => [...old, userMsg]);
    setLoading(true);
    try {
      const data = await fetchJson("/chat", {
        method: "POST",
        body: JSON.stringify({ message: question }),
      });
      const answer = data && typeof data.response === "string" ? data.response : "No response returned.";
      setMessages(old => [...old, {
        role: "assistant",
        content: answer,
        id: Date.now() + 1,
        created_at: new Date().toISOString(),
      }]);
    } catch (err) {
      if (err && err.status === 401) setAuthRequired(true);
      setMessages(old => [...old, {
        role: "system",
        content: err.message,
        id: Date.now() + 2,
        created_at: new Date().toISOString(),
      }]);
    } finally {
      setLoading(false);
    }
  }, [loading, fetchJson]);

  const newChat = useCallback(() => {
    setMessages([]);
    setHistory([]);
    setScreen("chat");
    setMenuOpen(false);
  }, []);

  const saveApi = useCallback(() => {
    const url = (apiInput || "").trim().replace(/\/$/, "");
    const token = apiTokenInput.trim();
    if (!url) {
      setStatusMessage("Enter a valid API base URL");
      return;
    }
    setApiBaseUrl(url);
    setApiInput(url);
    if (token) {
      setApiToken(token);
      setAuthRequired(false);
    }
    setStatusMessage("Saved — testing connection…");
    testConnection();
    if (online) loadHistory();
  }, [apiInput, apiTokenInput, online, testConnection, loadHistory]);

  // ---------------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------------
  useEffect(() => {
    testConnection();
    loadHistory();
  }, [testConnection, loadHistory]);

  useEffect(() => {
    // Re-check whenever the API URL changes.
    testConnection();
  }, [apiBaseUrl, testConnection]);

  // Auto-scroll chat to bottom when messages or loading change.
  useEffect(() => {
    if (screen === "chat" && chatScrollRef.current) {
      setTimeout(() => {
        try { chatScrollRef.current.scrollToEnd({ animated: true }); } catch (e) {}
      }, 100);
    }
  }, [messages, loading, screen]);

  // Load feature data when their screens are opened.
  useEffect(() => {
    if (screen === "agents") {
      fetchJson("/agents").then(d => setAgents(Array.isArray(d) ? d : [])).catch(() => setAgents([]));
    } else if (screen === "tools") {
      fetchJson("/tools").then(d => setTools(Array.isArray(d) ? d : [])).catch(() => setTools([]));
    } else if (screen === "memory") {
      fetchJson("/memory").then(d => setMemories(Array.isArray(d) ? d : [])).catch(() => setMemories([]));
    } else if (screen === "history") {
      loadHistory();
    }
  }, [screen, fetchJson, loadHistory]);

  const screenTitle = screen === "chat" ? "Conversation"
    : screen === "history" ? "History"
    : screen === "agents" ? "AI Agents"
    : screen === "tools" ? "Tools"
    : screen === "files" ? "Files"
    : screen === "memory" ? "Memory"
    : "Settings";

  // ---------------------------------------------------------------------------
  // UI components
  // ---------------------------------------------------------------------------
  const renderMessage = item => {
    const isUser = item.role === "user";
    const isSystem = item.role === "system";
    return (
      <View key={item.id != null ? item.id : Math.random()} style={[styles.message, isUser ? styles.userMessage : isSystem ? styles.systemMessage : styles.aiMessage]}>
        <Text style={styles.messageRole}>
          {isSystem ? "NOTICE" : isUser ? "YOU" : "✦  ZELQI"}
        </Text>
        {isUser || isSystem ? (
          <Text style={styles.messageText}>{item.content}</Text>
        ) : (
          <Markdown content={item.content} />
        )}
        {item.created_at && (
          <Text style={styles.messageTime}>{new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</Text>
        )}
      </View>
    );
  };

  const renderHistoryItem = item => (
    <TouchableOpacity style={styles.historyItem} onPress={() => { setScreen("chat"); setMenuOpen(false); }}>
      <Text style={styles.historyRole}>{item.role === "user" ? "YOU" : "✦  ZELQI"}</Text>
      <Text style={styles.historyText}>{item.content}</Text>
      <Text style={styles.historyTime}>
        {item.created_at ? new Date(item.created_at).toLocaleString() : ""}
      </Text>
    </TouchableOpacity>
  );

  const renderDrawerItem = (label, glyph, onPress) => (
    <TouchableOpacity style={styles.drawerItem} onPress={onPress}>
      <Text style={styles.drawerItemGlyph}>{glyph}</Text>
      <Text style={styles.drawerItemText}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" backgroundColor="#0b0d12" />
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        enabled={Platform.OS === "ios"}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.menuButton} onPress={() => setMenuOpen(true)}>
            <Text style={styles.menuGlyph}>☰</Text>
          </TouchableOpacity>
          {screen !== "chat" && (
            <TouchableOpacity style={styles.menuButton} onPress={() => setScreen("chat")}>
              <Text style={styles.menuGlyph}>‹</Text>
            </TouchableOpacity>
          )}
          <View style={styles.brandMark}>
            <Text style={styles.brandGlyph}>✦</Text>
          </View>
          <View style={styles.brandText}>
            <Text style={styles.logo}>ZELQI</Text>
            <Text style={styles.subLogo}>AI WORKSPACE</Text>
          </View>
          <View style={styles.titleWrap}>
            <Text style={styles.headerTitle}>{screenTitle}</Text>
          </View>
          <View style={styles.statusPill}>
            <View style={[styles.dot, online === true ? styles.online : online === false ? styles.offline : styles.unknown]} />
            <Text style={styles.statusText}>
              {online === true ? "Online" : online === false ? "Offline" : "Checking…"}
            </Text>
          </View>
        </View>

        {/* Chat screen */}
        {screen === "chat" && (
          <ScrollView
            ref={chatScrollRef}
            style={styles.chatArea}
            contentContainerStyle={styles.chatContent}
            keyboardShouldPersistTaps="handled"
          >
            {authRequired && (
              <View style={styles.authBanner}>
                <Text style={styles.authBannerText}>
                  Authentication required. Add your mobile API token in Settings, then save & connect.
                </Text>
                <TouchableOpacity onPress={() => setScreen("settings")}>
                  <Text style={styles.authBannerLink}>Open Settings</Text>
                </TouchableOpacity>
              </View>
            )}
            {messages.length === 0 ? (
              <View style={styles.welcome}>
                <View style={styles.heroIcon}>
                  <Text style={styles.heroGlyph}>✦</Text>
                </View>
                <Text style={styles.eyebrow}>YOUR AI, ALL IN ONE PLACE</Text>
                <Text style={styles.title}>What can I help you with?</Text>
                <Text style={styles.subtitle}>Ask a question, explore an idea, or get something done.</Text>
                <View style={styles.promptGrid}>
                  {[
                    { label: "Learn something", prompt: "Explain a complex topic simply." },
                    { label: "Build with code", prompt: "Help me plan an app." },
                    { label: "Write anything", prompt: "Draft a professional email." },
                    { label: "Explore an idea", prompt: "Compare two ideas for me." },
                  ].map((item, i) => (
                    <TouchableOpacity
                      key={i}
                      style={styles.prompt}
                      onPress={() => send(item.prompt)}
                    >
                      <Text style={styles.promptTitle}>{item.label}</Text>
                      <Text style={styles.promptText}>{item.prompt}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : (
              messages.map(renderMessage)
            )}
            {loading && (
              <View style={styles.loading}>
                <ActivityIndicator color="#a78bfa" />
                <Text style={styles.loadingText}>ZELQI is thinking…</Text>
              </View>
            )}
          </ScrollView>
        )}

        {/* History screen */}
        {screen === "history" && (
          <ScrollView style={styles.chatArea} contentContainerStyle={styles.chatContent}>
            {history.length === 0 ? (
              <View style={styles.welcome}>
                <View style={styles.heroIcon}>
                  <Text style={styles.heroGlyph}>◷</Text>
                </View>
                <Text style={styles.eyebrow}>CHAT HISTORY</Text>
                <Text style={styles.title}>No history yet</Text>
                <Text style={styles.subtitle}>Start a conversation and it will appear here.</Text>
                <TouchableOpacity style={styles.prompt} onPress={() => setScreen("chat")}>
                  <Text style={styles.promptTitle}>Open chat</Text>
                  <Text style={styles.promptText}>Start a new conversation</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <FlatList
                data={history}
                renderItem={({ item }) => renderHistoryItem(item)}
                keyExtractor={item => String(item.id != null ? item.id : Math.random())}
                contentContainerStyle={styles.historyList}
              />
            )}
          </ScrollView>
        )}

        {/* Settings screen */}
        {screen === "settings" && (
          <ScrollView style={styles.chatArea} contentContainerStyle={styles.settingsContent}>
            <View style={settingsCard}>
              <Text style={styles.settingsLabel}>BACKEND API</Text>
              <TextInput
                value={apiInput}
                onChangeText={setApiInput}
                placeholder="http://<computer-lan-ip>:8000"
                placeholderTextColor="#7f8798"
                style={styles.settingsInput}
                autoCapitalize="none"
                spellCheck={false}
              />
              <Text style={[styles.settingsLabel, { marginTop: 4 }]}>API TOKEN</Text>
              <TextInput
                value={apiTokenInput}
                onChangeText={setApiTokenInput}
                placeholder="Mobile API token from backend .env"
                placeholderTextColor="#7f8798"
                style={styles.settingsInput}
                autoCapitalize="none"
                secureTextEntry
                spellCheck={false}
              />
              <View style={styles.settingsRow}>
                <TouchableOpacity style={[styles.settingsButton, styles.settingsButtonOutline]} onPress={testConnection}>
                  <Text style={styles.settingsButtonText}>Test connection</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.settingsButton} onPress={saveApi}>
                  <Text style={styles.settingsButtonText}>Save &amp; connect</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.statusText}>{statusMessage}</Text>
            </View>

            <View style={settingsCard}>
              <Text style={styles.settingsLabel}>APP</Text>
              <TouchableOpacity style={styles.settingsRow} onPress={newChat}>
                <Text style={styles.settingsRowText}>＋   New chat</Text>
                <Text style={styles.settingsRowRight}>Clear current conversation</Text>
              </TouchableOpacity>
              <View style={styles.settingsDivider} />
              <TouchableOpacity style={styles.settingsRow}>
                <Text style={styles.settingsRowText}>ZELQI version</Text>
                <Text style={styles.settingsRowRight}>0.2.0 (Expo SDK 52)</Text>
              </TouchableOpacity>
              <View style={styles.settingsDivider} />
              <TouchableOpacity style={styles.settingsRow}>
                <Text style={styles.settingsRowText}>Framework</Text>
                <Text style={styles.settingsRowRight}>React Native 0.76.9 · Expo 52</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.settingsFooter}>
              <Text style={styles.settingsFooterText}>
                AI responses come from your ZELQI backend — no mock responses are used.
              </Text>
              <Text style={styles.settingsFooterText}>
                Keep your phone and computer on the same Wi-Fi and enter your computer's LAN IP above.
              </Text>
            </View>
          </ScrollView>
        )}

        {/* AI Agents screen */}
        {screen === "agents" && (
          <ScrollView style={styles.chatArea} contentContainerStyle={styles.settingsContent}>
            <View style={settingsCard}>
              <Text style={styles.settingsLabel}>AI AGENTS</Text>
              {agents.length === 0 ? (
                <Text style={styles.settingsRowText}>No agents available or backend unreachable.</Text>
              ) : agents.map((a, i) => (
                <View key={i} style={styles.settingsRow}>
                  <Text style={styles.settingsRowText}>{a.id || a.name || "Agent"}</Text>
                  <Text style={styles.settingsRowRight}>{a.status || "ready"}</Text>
                </View>
              ))}
            </View>
            <View style={styles.settingsFooter}>
              <Text style={styles.settingsFooterText}>Agents run on the backend. Sending a task requires a backend agent endpoint.</Text>
            </View>
          </ScrollView>
        )}

        {/* Tools screen */}
        {screen === "tools" && (
          <ScrollView style={styles.chatArea} contentContainerStyle={styles.settingsContent}>
            <View style={settingsCard}>
              <Text style={styles.settingsLabel}>TOOLS</Text>
              {tools.length === 0 ? (
                <Text style={styles.settingsRowText}>No tools available or backend unreachable.</Text>
              ) : tools.map((t, i) => (
                <View key={i} style={styles.settingsRow}>
                  <Text style={styles.settingsRowText}>{t.name || t.id || "Tool"}</Text>
                  <Text style={styles.settingsRowRight}>{t.description || ""}</Text>
                </View>
              ))}
            </View>
            <View style={styles.settingsFooter}>
              <Text style={styles.settingsFooterText}>Tools are provided by the backend. Execution from mobile is not yet wired.</Text>
            </View>
          </ScrollView>
        )}

        {/* Files screen */}
        {screen === "files" && (
          <ScrollView style={styles.chatArea} contentContainerStyle={styles.settingsContent}>
            <View style={settingsCard}>
              <Text style={styles.settingsLabel}>FILES</Text>
              <Text style={styles.settingsRowText}>File upload/download from mobile is not yet available in this build.</Text>
              <View style={styles.settingsDivider} />
              <Text style={styles.settingsRowRight}>Use the backend /api/files/upload endpoint from the web client for now.</Text>
            </View>
          </ScrollView>
        )}

        {/* Memory screen */}
        {screen === "memory" && (
          <ScrollView style={styles.chatArea} contentContainerStyle={styles.settingsContent}>
            <View style={settingsCard}>
              <Text style={styles.settingsLabel}>MEMORY</Text>
              {memories.length === 0 ? (
                <Text style={styles.settingsRowText}>No saved memories.</Text>
              ) : memories.map((m, i) => (
                <View key={i} style={styles.settingsRow}>
                  <Text style={styles.settingsRowText}>{m.content || m.text || JSON.stringify(m)}</Text>
                </View>
              ))}
            </View>
          </ScrollView>
        )}

        {/* Composer (chat screen only) */}
        {screen === "chat" && (
          <View style={styles.composerWrap}>
            <View style={styles.composer}>
              <TextInput
                value={message}
                onChangeText={setMessage}
                placeholder="Message ZELQI…"
                placeholderTextColor="#7f8798"
                multiline
                style={styles.input}
                onSubmitEditing={() => send(message)}
                returnKeyType="send"
                blurOnSubmit={false}
                onFocus={() => setComposerFocused(true)}
                onBlur={() => setComposerFocused(false)}
              />
              <View style={styles.composerBottom}>
                <Text style={styles.hint}>AI can make mistakes. Check important information.</Text>
                <TouchableOpacity
                  style={[styles.sendButton, (!message.trim() || loading) && styles.sendDisabled]}
                  disabled={!message.trim() || loading}
                  onPress={() => send(message)}
                >
                  <Text style={styles.sendGlyph}>↑</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>

      {/* Sidebar / drawer */}
      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <TouchableOpacity style={styles.modalShade} activeOpacity={1} onPress={() => setMenuOpen(false)}>
          <View style={styles.drawer}>
            <View style={styles.drawerBrand}>
              <Text style={styles.logo}>ZELQI</Text>
              <Text style={styles.subLogo}>AI WORKSPACE</Text>
            </View>
            {renderDrawerItem("New chat", "+", newChat)}
            {renderDrawerItem("Chat history", "H", () => { setScreen("history"); setMenuOpen(false); })}
            {renderDrawerItem("AI Agents", "A", () => { setScreen("agents"); setMenuOpen(false); })}
            {renderDrawerItem("Tools", "T", () => { setScreen("tools"); setMenuOpen(false); })}
            {renderDrawerItem("Files", "F", () => { setScreen("files"); setMenuOpen(false); })}
            {renderDrawerItem("Memory", "M", () => { setScreen("memory"); setMenuOpen(false); })}
            {renderDrawerItem("Settings", "S", () => { setScreen("settings"); setMenuOpen(false); })}
            <View style={styles.drawerDivider} />
            <Text style={styles.drawerLabel}>WORKSPACE</Text>
            <TouchableOpacity style={styles.drawerItem} onPress={() => { setScreen("chat"); setMenuOpen(false); }}>
              <Text style={styles.drawerItemGlyph}>▣</Text>
              <Text style={styles.drawerItemText}>Chat</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.drawerItem} onPress={() => { setScreen("history"); setMenuOpen(false); }}>
              <Text style={styles.drawerItemGlyph}>◷</Text>
              <Text style={styles.drawerItemText}>Chat history</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.drawerItem} onPress={() => { setScreen("agents"); setMenuOpen(false); }}>
              <Text style={styles.drawerItemGlyph}>✧</Text>
              <Text style={styles.drawerItemText}>AI agents</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.drawerItem} onPress={() => { setScreen("tools"); setMenuOpen(false); }}>
              <Text style={styles.drawerItemGlyph}>⌘</Text>
              <Text style={styles.drawerItemText}>Tools</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.drawerItem} onPress={() => { setScreen("files"); setMenuOpen(false); }}>
              <Text style={styles.drawerItemGlyph}>▤</Text>
              <Text style={styles.drawerItemText}>Files</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.drawerItem} onPress={() => { setScreen("memory"); setMenuOpen(false); }}>
              <Text style={styles.drawerItemGlyph}>◉</Text>
              <Text style={styles.drawerItemText}>Memory</Text>
            </TouchableOpacity>
            <View style={styles.drawerFoot}>
              <Text style={styles.drawerFootText}>ZELQI AI · {online === true ? "Backend online" : online === false ? "Backend offline" : "Checking…"}</Text>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const settingsCard = { marginHorizontal: 16, marginBottom: 16, backgroundColor: "#141821", borderWidth: 1, borderColor: "#242b37", borderRadius: 12, padding: 16 };

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0b0d12" },
  screen: { flex: 1, backgroundColor: "#0b0d12" },

  header: { height: 64, flexDirection: "row", alignItems: "center", paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: "#202530" },
  menuButton: { width: 36, height: 36, justifyContent: "center" },
  menuGlyph: { color: "#aab1c0", fontSize: 21 },
  brandMark: { width: 32, height: 32, borderRadius: 10, backgroundColor: "#8c70e5", alignItems: "center", justifyContent: "center", marginLeft: 4 },
  brandGlyph: { color: "white", fontSize: 20 },
  brandText: { marginLeft: 9 },
  logo: { color: "#f1effa", fontSize: 15, fontWeight: "800", letterSpacing: 2 },
  subLogo: { color: "#7d8493", fontSize: 8, letterSpacing: 1.6, marginTop: 1 },
  titleWrap: { flex: 1, alignItems: "center" },
  headerTitle: { color: "#f1f2f7", fontSize: 13, fontWeight: "700", letterSpacing: 1 },
  statusPill: { marginLeft: "auto", flexDirection: "row", alignItems: "center", paddingHorizontal: 9, paddingVertical: 6, borderRadius: 20, backgroundColor: "#171b24" },
  dot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  online: { backgroundColor: "#54c99a" },
  offline: { backgroundColor: "#e07878" },
  unknown: { backgroundColor: "#c9a227" },
  statusText: { color: "#aeb5c2", fontSize: 9 },

  chatArea: { flex: 1 },
  chatContent: { padding: 17, flexGrow: 1, justifyContent: "flex-start" },
  welcome: { alignItems: "center", paddingVertical: 20 },
  heroIcon: { width: 56, height: 56, borderRadius: 18, backgroundColor: "#8064dc", alignItems: "center", justifyContent: "center", marginBottom: 18 },
  heroGlyph: { color: "white", fontSize: 26 },
  eyebrow: { color: "#a78bfa", fontSize: 9, fontWeight: "700", letterSpacing: 2 },
  title: { color: "#f1f2f7", fontSize: 28, fontWeight: "700", textAlign: "center", marginTop: 10 },
  subtitle: { color: "#9098a8", fontSize: 12, textAlign: "center", marginTop: 8, lineHeight: 18 },
  promptGrid: { width: "100%", flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginTop: 24 },
  prompt: { width: "48.5%", minHeight: 96, backgroundColor: "#141821", borderColor: "#272d39", borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 10, justifyContent: "center" },
  promptTitle: { color: "#e6e8ef", fontSize: 12, fontWeight: "700" },
  promptText: { color: "#939bab", fontSize: 10, lineHeight: 15, marginTop: 6 },

  message: { padding: 14, borderRadius: 12, marginBottom: 12, borderWidth: 1, maxWidth: "92%" },
  userMessage: { backgroundColor: "#1b1e2b", borderColor: "#343047", alignSelf: "flex-end" },
  aiMessage: { backgroundColor: "#121720", borderColor: "#242b37", alignSelf: "flex-start" },
  systemMessage: { backgroundColor: "#1a1f29", borderColor: "#e07878", alignSelf: "center" },
  messageRole: { color: "#a78bfa", fontSize: 9, fontWeight: "800", letterSpacing: 1, marginBottom: 7 },
  messageText: { color: "#e7eaf1", fontSize: 13.5, lineHeight: 21 },
  messageTime: { color: "#737d8e", fontSize: 8, marginTop: 4 },

  historyList: { padding: 14 },
  historyItem: { padding: 14, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: "#242b37", backgroundColor: "#121720" },
  historyRole: { color: "#a78bfa", fontSize: 9, fontWeight: "800", letterSpacing: 1, marginBottom: 6 },
  historyText: { color: "#e7eaf1", fontSize: 13.5, lineHeight: 21, marginBottom: 6 },
  historyTime: { color: "#737d8e", fontSize: 8 },

  settingsContent: { padding: 16 },
  settingsLabel: { color: "#a78bfa", fontSize: 9, fontWeight: "700", letterSpacing: 1.5, marginBottom: 10 },
  settingsInput: { minHeight: 44, backgroundColor: "#11141b", borderWidth: 1, borderColor: "#303644", borderRadius: 10, color: "#f1f2f7", fontSize: 13, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12 },
  settingsRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 10 },
  settingsButton: { flex: 1, backgroundColor: "#9b80ed", borderRadius: 10, paddingVertical: 9, alignItems: "center", marginRight: 8 },
  settingsButtonOutline: { backgroundColor: "#1b1e2b", borderWidth: 1, borderColor: "#514478" },
  settingsButtonText: { color: "#f1f2f7", fontSize: 12, fontWeight: "700" },
  settingsRowText: { color: "#c0c6d2", fontSize: 13 },
  settingsRowRight: { color: "#7f8999", fontSize: 11 },
  settingsDivider: { height: 1, backgroundColor: "#242b37", marginVertical: 6 },
  settingsFooter: { marginHorizontal: 16, marginTop: 8 },
  settingsFooterText: { color: "#70798a", fontSize: 9, lineHeight: 15, marginBottom: 6 },

  authBanner: { backgroundColor: "#2a2036", borderWidth: 1, borderColor: "#6b4f9e", borderRadius: 12, padding: 14, marginBottom: 14 },
  authBannerText: { color: "#e6e8ef", fontSize: 12, lineHeight: 18 },
  authBannerLink: { color: "#c4b0fd", fontSize: 12, fontWeight: "700", marginTop: 8 },

  loading: { flexDirection: "row", alignItems: "center", padding: 12 },
  loadingText: { color: "#9da5b4", fontSize: 11, marginLeft: 9 },

  composerWrap: { paddingHorizontal: 13, paddingTop: 8, paddingBottom: 16 },
  composer: { borderRadius: 14, borderWidth: 1, borderColor: "#303644", backgroundColor: "#141821", padding: 11 },
  input: { minHeight: 40, maxHeight: 110, color: "#f1f2f7", fontSize: 13, padding: 2, textAlignVertical: "top" },
  composerBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 },
  hint: { color: "#70798a", fontSize: 9, flex: 1 },
  sendButton: { width: 34, height: 34, borderRadius: 10, backgroundColor: "#9b80ed", alignItems: "center", justifyContent: "center" },
  sendDisabled: { opacity: 0.35 },
  sendGlyph: { color: "white", fontSize: 23, fontWeight: "700", marginTop: -3 },

  modalShade: { flex: 1, backgroundColor: "rgba(0,0,0,.55)", flexDirection: "row" },
  drawer: { width: 280, backgroundColor: "#11141b", padding: 20, paddingTop: 42 },
  drawerBrand: { marginBottom: 22 },
  drawerItem: { flexDirection: "row", alignItems: "center", paddingVertical: 11 },
  drawerItemGlyph: { color: "#a78bfa", fontSize: 15, marginRight: 10, width: 20 },
  drawerItemText: { color: "#c0c6d2", fontSize: 13 },
  drawerDivider: { height: 1, backgroundColor: "#242b37", marginVertical: 14 },
  drawerLabel: { color: "#737d8e", fontSize: 9, letterSpacing: 1.8, marginBottom: 10 },
  drawerFoot: { marginTop: "auto", borderTopWidth: 1, borderTopColor: "#282e39", paddingTop: 14 },
  drawerFootText: { color: "#7f8999", fontSize: 10 },
});
