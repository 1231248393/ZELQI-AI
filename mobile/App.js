import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet,
  ActivityIndicator, SafeAreaView, KeyboardAvoidingView, Platform, Modal
} from "react-native";

// Android emulator: 10.0.2.2. For a physical phone, replace with your computer's LAN IP.
const API = "http://10.0.2.2:8000/api";

export default function App() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [online, setOnline] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    fetch(`${API}/health`).then(r => { if (!r.ok) throw new Error(); setOnline(true); }).catch(() => setOnline(false));
    fetch(`${API}/chat/history`).then(r => r.json()).then(data => {
      if (Array.isArray(data)) setMessages(data.map(item => ({ role: item.role, content: item.content })));
    }).catch(() => {});
  }, []);

  async function send(text = message) {
    const question = text.trim();
    if (!question || loading) return;
    setMessage("");
    setMessages(old => [...old, { role: "user", content: question }]);
    setLoading(true);
    try {
      const response = await fetch(`${API}/chat`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Request failed");
      setMessages(old => [...old, { role: "assistant", content: data.response || "No response returned." }]);
    } catch (error) {
      setMessages(old => [...old, { role: "system", content: error.message }]);
    } finally { setLoading(false); }
  }

  function newChat() { setMessages([]); setMenuOpen(false); }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.menuButton} onPress={() => setMenuOpen(true)}><Text style={styles.menuGlyph}>☰</Text></TouchableOpacity>
          <View style={styles.brandMark}><Text style={styles.brandGlyph}>✦</Text></View>
          <View style={styles.brandText}><Text style={styles.logo}>ZELQI</Text><Text style={styles.subLogo}>AI WORKSPACE</Text></View>
          <View style={styles.statusPill}><View style={[styles.dot, online ? styles.online : styles.offline]}/><Text style={styles.statusText}>{online ? "Online" : "Offline"}</Text></View>
        </View>

        <ScrollView style={styles.chatArea} contentContainerStyle={styles.chatContent} keyboardShouldPersistTaps="handled">
          {messages.length === 0 ? (
            <View style={styles.welcome}>
              <View style={styles.heroIcon}><Text style={styles.heroGlyph}>✦</Text></View>
              <Text style={styles.eyebrow}>YOUR AI, ALL IN ONE PLACE</Text>
              <Text style={styles.title}>What can I help you with?</Text>
              <Text style={styles.subtitle}>Ask a question, explore an idea, or get something done.</Text>
              <View style={styles.promptGrid}>
                {["Explain a complex topic simply.", "Help me plan an app.", "Draft a professional email.", "Compare two ideas for me."].map((prompt, i) => (
                  <TouchableOpacity key={i} style={styles.prompt} onPress={() => send(prompt)}><Text style={styles.promptTitle}>{["Learn something", "Build with code", "Write anything", "Explore an idea"][i]}</Text><Text style={styles.promptText}>{prompt}</Text></TouchableOpacity>
                ))}
              </View>
            </View>
          ) : messages.map((item, i) => (
            <View key={i} style={[styles.message, item.role === "user" ? styles.userMessage : styles.aiMessage]}>
              <Text style={styles.messageRole}>{item.role === "assistant" ? "✦  ZELQI" : item.role === "user" ? "YOU" : "NOTICE"}</Text>
              <Text style={styles.messageText}>{item.content}</Text>
            </View>
          ))}
          {loading && <View style={styles.loading}><ActivityIndicator color="#a78bfa"/><Text style={styles.loadingText}>ZELQI is thinking…</Text></View>}
        </ScrollView>

        <View style={styles.composerWrap}>
          <View style={styles.composer}>
            <TextInput value={message} onChangeText={setMessage} placeholder="Message ZELQI…" placeholderTextColor="#7f8798" multiline style={styles.input} onSubmitEditing={() => send()} returnKeyType="send" blurOnSubmit={false}/>
            <View style={styles.composerBottom}><Text style={styles.hint}>AI can make mistakes. Check important information.</Text><TouchableOpacity style={[styles.sendButton, (!message.trim() || loading) && styles.sendDisabled]} disabled={!message.trim() || loading} onPress={() => send()}><Text style={styles.sendGlyph}>↑</Text></TouchableOpacity></View>
          </View>
        </View>

        <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
          <TouchableOpacity style={styles.modalShade} activeOpacity={1} onPress={() => setMenuOpen(false)}>
            <View style={styles.drawer}>
              <View style={styles.drawerBrand}><Text style={styles.logo}>ZELQI</Text><Text style={styles.subLogo}>AI WORKSPACE</Text></View>
              <TouchableOpacity style={styles.newChat} onPress={newChat}><Text style={styles.newChatText}>＋   New chat</Text></TouchableOpacity>
              <Text style={styles.drawerLabel}>WORKSPACE</Text>
              <Text style={styles.drawerItem}>▣   Chat</Text><Text style={styles.drawerItem}>◷   Chat history</Text><Text style={styles.drawerItem}>✧   AI agents</Text><Text style={styles.drawerItem}>⌘   Tools</Text><Text style={styles.drawerItem}>▤   Files</Text><Text style={styles.drawerItem}>◉   Memory</Text>
              <View style={styles.drawerFoot}><Text style={styles.drawerFootText}>ZELQI AI · {online ? "Backend online" : "Backend offline"}</Text></View>
            </View>
          </TouchableOpacity>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0b0d12" }, screen: { flex: 1, backgroundColor: "#0b0d12" },
  header: { height: 64, flexDirection: "row", alignItems: "center", paddingHorizontal: 15, borderBottomWidth: 1, borderBottomColor: "#202530" },
  menuButton: { width: 34, height: 36, justifyContent: "center" }, menuGlyph: { color: "#aab1c0", fontSize: 21 },
  brandMark: { width: 32, height: 32, borderRadius: 10, backgroundColor: "#8c70e5", alignItems: "center", justifyContent: "center", marginLeft: 4 }, brandGlyph: { color: "white", fontSize: 20 },
  brandText: { marginLeft: 9 }, logo: { color: "#f1effa", fontSize: 15, fontWeight: "800", letterSpacing: 2 }, subLogo: { color: "#7d8493", fontSize: 8, letterSpacing: 1.6, marginTop: 1 },
  statusPill: { marginLeft: "auto", flexDirection: "row", alignItems: "center", paddingHorizontal: 9, paddingVertical: 6, borderRadius: 20, backgroundColor: "#171b24" }, dot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 }, online: { backgroundColor: "#54c99a" }, offline: { backgroundColor: "#e07878" }, statusText: { color: "#aeb5c2", fontSize: 10 },
  chatArea: { flex: 1 }, chatContent: { padding: 17, flexGrow: 1, justifyContent: "center" }, welcome: { alignItems: "center", paddingVertical: 25 }, heroIcon: { width: 52, height: 52, borderRadius: 17, backgroundColor: "#8064dc", alignItems: "center", justifyContent: "center", marginBottom: 20 }, heroGlyph: { color: "white", fontSize: 25 },
  eyebrow: { color: "#a78bfa", fontSize: 9, fontWeight: "700", letterSpacing: 2 }, title: { color: "#f1f2f7", fontSize: 29, fontWeight: "700", textAlign: "center", marginTop: 12 }, subtitle: { color: "#9098a8", fontSize: 12, textAlign: "center", marginTop: 9, lineHeight: 18 },
  promptGrid: { width: "100%", flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginTop: 27 }, prompt: { width: "48.5%", minHeight: 92, backgroundColor: "#141821", borderColor: "#272d39", borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 9, justifyContent: "center" }, promptTitle: { color: "#e6e8ef", fontSize: 12, fontWeight: "700" }, promptText: { color: "#939bab", fontSize: 10, lineHeight: 15, marginTop: 6 },
  message: { padding: 14, borderRadius: 12, marginBottom: 12, borderWidth: 1 }, userMessage: { backgroundColor: "#1b1e2b", borderColor: "#343047" }, aiMessage: { backgroundColor: "#121720", borderColor: "#242b37" }, messageRole: { color: "#a78bfa", fontSize: 9, fontWeight: "800", letterSpacing: 1, marginBottom: 8 }, messageText: { color: "#e7eaf1", fontSize: 13, lineHeight: 21 }, loading: { flexDirection: "row", alignItems: "center", padding: 12 }, loadingText: { color: "#9da5b4", fontSize: 11, marginLeft: 9 },
  composerWrap: { paddingHorizontal: 13, paddingTop: 8, paddingBottom: 13 }, composer: { borderRadius: 14, borderWidth: 1, borderColor: "#303644", backgroundColor: "#141821", padding: 11 }, input: { minHeight: 40, maxHeight: 110, color: "#f1f2f7", fontSize: 13, padding: 2, textAlignVertical: "top" }, composerBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 }, hint: { color: "#70798a", fontSize: 9, flex: 1 }, sendButton: { width: 33, height: 33, borderRadius: 10, backgroundColor: "#9b80ed", alignItems: "center", justifyContent: "center" }, sendDisabled: { opacity: .35 }, sendGlyph: { color: "white", fontSize: 23, fontWeight: "700", marginTop: -3 },
  modalShade: { flex: 1, backgroundColor: "rgba(0,0,0,.55)", flexDirection: "row" }, drawer: { width: 285, backgroundColor: "#11141b", padding: 20, paddingTop: 45 }, drawerBrand: { marginBottom: 26 }, newChat: { borderWidth: 1, borderColor: "#514478", backgroundColor: "#211c32", padding: 13, borderRadius: 10, marginBottom: 28 }, newChatText: { color: "#c3b3ff", fontSize: 13, fontWeight: "700" }, drawerLabel: { color: "#737d8e", fontSize: 9, letterSpacing: 1.8, marginBottom: 12 }, drawerItem: { color: "#c0c6d2", fontSize: 13, paddingVertical: 13 }, drawerFoot: { marginTop: "auto", borderTopWidth: 1, borderTopColor: "#282e39", paddingTop: 15 }, drawerFootText: { color: "#7f8999", fontSize: 10 }
});
