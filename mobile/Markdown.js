import React from "react";
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Linking
} from "react-native";

// ---------------------------------------------------------------------------
// ZELQI Markdown renderer (dependency-free, Expo Go safe)
// Parses a small but useful subset of Markdown and renders React Native views.
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: { width: "100%" },
  heading: { color: "#f1f2f7", fontWeight: "800", marginTop: 10, marginBottom: 6, lineHeight: 24 },
  h1: { fontSize: 19 },
  h2: { fontSize: 17 },
  h3: { fontSize: 15 },
  paragraph: { color: "#e7eaf1", fontSize: 13.5, lineHeight: 21, marginBottom: 8 },
  bold: { fontWeight: "700", color: "#f1f2f7" },
  italic: { fontStyle: "italic" },
  codeInline: { fontFamily: "monospace", backgroundColor: "#1b1e2b", color: "#c3b3ff", paddingHorizontal: 4, borderRadius: 4, fontSize: 12.5 },
  codeBlock: { backgroundColor: "#0b0d12", borderWidth: 1, borderColor: "#242b37", borderRadius: 10, padding: 10, marginVertical: 8 },
  codeText: { fontFamily: "monospace", color: "#c3b3ff", fontSize: 12, lineHeight: 18 },
  codeScroll: { width: "100%" },
  bulletRow: { flexDirection: "row", marginBottom: 4, alignItems: "flex-start" },
  bulletGlyph: { color: "#a78bfa", width: 16, fontSize: 13, lineHeight: 21 },
  bulletText: { color: "#e7eaf1", fontSize: 13.5, lineHeight: 21, flex: 1 },
  numGlyph: { color: "#a78bfa", width: 22, fontSize: 13, lineHeight: 21, fontWeight: "700" },
  quote: { borderLeftWidth: 3, borderLeftColor: "#8c70e5", paddingLeft: 10, marginVertical: 6, backgroundColor: "#121720", paddingVertical: 6, borderRadius: 4 },
  quoteText: { color: "#aab1c0", fontSize: 13, lineHeight: 20, fontStyle: "italic" },
  link: { color: "#a78bfa", textDecorationLine: "underline" },
  spacer: { height: 4 },
});

function renderInline(text, keyPrefix = "i") {
  // Split into tokens: code, bold, italic, links, plain
  const nodes = [];
  let remaining = text;
  let idx = 0;
  // Simple state machine over the string
  const push = (node) => { nodes.push(node); };

  // We'll parse char by char with a regex tokenizer approach
  const tokenRegex = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*]+\*)|(_[^_]+_)|(\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let m;
  while ((m = tokenRegex.exec(text)) !== null) {
    if (m.index > last) {
      push(<Text key={`${keyPrefix}-p-${idx++}`}>{text.slice(last, m.index)}</Text>);
    }
    const tok = m[0];
    if (tok.startsWith("`")) {
      push(<Text key={`${keyPrefix}-c-${idx++}`} style={styles.codeInline}>{tok.slice(1, -1)}</Text>);
    } else if (tok.startsWith("**")) {
      push(<Text key={`${keyPrefix}-b-${idx++}`} style={styles.bold}>{tok.slice(2, -2)}</Text>);
    } else if (tok.startsWith("*")) {
      push(<Text key={`${keyPrefix}-it-${idx++}`} style={styles.italic}>{tok.slice(1, -1)}</Text>);
    } else if (tok.startsWith("_")) {
      push(<Text key={`${keyPrefix}-it2-${idx++}`} style={styles.italic}>{tok.slice(1, -1)}</Text>);
    } else if (tok.startsWith("[")) {
      const lm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (lm) {
        const [, label, url] = lm;
        const safe = /^https?:\/\//i.test(url) ? url : null;
        push(
          <Text
            key={`${keyPrefix}-l-${idx++}`}
            style={styles.link}
            onPress={safe ? () => Linking.openURL(safe).catch(() => {}) : undefined}
          >
            {label}
          </Text>
        );
      } else {
        push(<Text key={`${keyPrefix}-t-${idx++}`}>{tok}</Text>);
      }
    } else {
      push(<Text key={`${keyPrefix}-t2-${idx++}`}>{tok}</Text>);
    }
    last = m.index + tok.length;
  }
  if (last < text.length) {
    push(<Text key={`${keyPrefix}-p2-${idx++}`}>{text.slice(last)}</Text>);
  }
  if (nodes.length === 0) {
    return <Text key={`${keyPrefix}-empty`}>{text}</Text>;
  }
  return nodes;
}

export default function Markdown({ content, style }) {
  if (!content || typeof content !== "string") {
    return <Text style={styles.paragraph}>{content == null ? "" : String(content)}</Text>;
  }

  const lines = content.split(/\n/);
  const blocks = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (/^```/.test(line)) {
      const codeLines = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      const code = codeLines.join("\n");
      blocks.push(
        <ScrollView key={`cb-${key++}`} horizontal style={styles.codeScroll} contentContainerStyle={{ paddingVertical: 2 }}>
          <View style={styles.codeBlock}>
            <Text style={styles.codeText}>{code}</Text>
          </View>
        </ScrollView>
      );
      continue;
    }

    // Heading
    const hm = line.match(/^(#{1,3})\s+(.*)$/);
    if (hm) {
      const level = hm[1].length;
      const style = [styles.heading, level === 1 ? styles.h1 : level === 2 ? styles.h2 : styles.h3];
      blocks.push(
        <Text key={`h-${key++}`} style={style}>
          {renderInline(hm[2], `h-${key}`)}
        </Text>
      );
      i++;
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      blocks.push(
        <View key={`q-${key++}`} style={styles.quote}>
          <Text style={styles.quoteText}>{renderInline(quoteLines.join(" "), `q-${key}`)}</Text>
        </View>
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, ""));
        i++;
      }
      blocks.push(
        <View key={`ul-${key++}`}>
          {items.map((it, idx) => (
            <View key={idx} style={styles.bulletRow}>
              <Text style={styles.bulletGlyph}>•</Text>
              <Text style={styles.bulletText}>{renderInline(it, `ul-${key}-${idx}`)}</Text>
            </View>
          ))}
        </View>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      let n = 1;
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push({ num: n++, text: lines[i].replace(/^\s*\d+\.\s+/, "") });
        i++;
      }
      blocks.push(
        <View key={`ol-${key++}`}>
          {items.map((it, idx) => (
            <View key={idx} style={styles.bulletRow}>
              <Text style={styles.numGlyph}>{it.num}.</Text>
              <Text style={styles.bulletText}>{renderInline(it.text, `ol-${key}-${idx}`)}</Text>
            </View>
          ))}
        </View>
      );
      continue;
    }

    // Empty line -> spacer
    if (line.trim() === "") {
      blocks.push(<View key={`sp-${key++}`} style={styles.spacer} />);
      i++;
      continue;
    }

    // Paragraph: collect consecutive non-empty lines
    const paraLines = [];
    while (i < lines.length) {
      const l = lines[i];
      if (l.trim() === "") break;
      if (/^```/.test(l) || /^(#{1,3})\s+/.test(l) || /^>\s?/.test(l) || /^\s*[-*+]\s+/.test(l) || /^\s*\d+\.\s+/.test(l)) break;
      paraLines.push(l);
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push(
        <Text key={`p-${key++}`} style={styles.paragraph}>
          {renderInline(paraLines.join(" "), `p-${key}`)}
        </Text>
      );
    }
  }

  return <View style={[styles.container, style]}>{blocks}</View>;
}
