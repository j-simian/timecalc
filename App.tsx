import { useState, useMemo } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { calculate } from "./src/engine";

export default function App() {
  const [input, setInput] = useState("");

  const result = useMemo(() => {
    try {
      return calculate(input);
    } catch {
      return "";
    }
  }, [input]);

  const handleHint = (text: string) => setInput(text);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <LinearGradient
        colors={["#0a0a1a", "#0f1628", "#0a0a1a"]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Ambient glow */}
      <View style={styles.glowContainer}>
        <View style={[styles.glow, styles.glowBlue, styles.blurred]} />
        <View style={[styles.glow, styles.glowPurple, styles.blurred]} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.safeArea}>
          <View style={styles.content}>
            <Text style={styles.title}>timecalc</Text>

            {/* Glass card */}
            <View style={styles.card}>
              <View style={styles.cardInner}>
                <Text style={styles.label}>Expression</Text>
                <TextInput
                  style={styles.input}
                  value={input}
                  onChangeText={setInput}
                  placeholder="5:00min/km * 21km"
                  placeholderTextColor="rgba(255,255,255,0.2)"
                  autoCapitalize="none"
                  autoCorrect={false}
                  selectionColor="#8b9cf7"
                />

                <View style={styles.divider} />

                <Text style={styles.label}>Result</Text>
                <Text
                  style={[styles.result, !result && styles.resultEmpty]}
                  numberOfLines={2}
                  adjustsFontSizeToFit
                >
                  {result || "\u2014"}
                </Text>
              </View>
            </View>

            {/* Hints */}
            <View style={styles.hints}>
              {["today - 2016-07-01", "5:00min/km * 42km", "1:30hr * 2"].map(
                (text) => (
                  <Pressable
                    key={text}
                    onPress={() => handleHint(text)}
                    style={({ pressed }) => [
                      styles.hint,
                      pressed && styles.hintPressed,
                    ]}
                  >
                    <Text style={styles.hintText}>{text}</Text>
                  </Pressable>
                ),
              )}
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: "#0a0a1a",
  },
  safeArea: {
    flex: 1,
    paddingTop: Platform.OS === "ios" ? 60 : 40,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  glowContainer: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
  },
  glow: {
    position: "absolute",
    width: 600,
    height: 600,
    borderRadius: 300,
  },
  blurred: {
    filter: "blur(150px)",
  } as any,
  glowBlue: {
    top: "10%",
    left: -200,
    backgroundColor: "rgba(99,130,255,0.12)",
  },
  glowPurple: {
    top: "35%",
    right: -200,
    backgroundColor: "rgba(160,100,255,0.10)",
  },
  title: {
    fontSize: 15,
    fontWeight: "600",
    color: "rgba(255,255,255,0.25)",
    letterSpacing: 6,
    textTransform: "uppercase",
    textAlign: "center",
    marginBottom: 28,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    backgroundColor: "rgba(255,255,255,0.04)",
    backdropFilter: "blur(300px)",
    WebkitBackdropFilter: "blur(300px)",
    // Shadow for depth
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 12,
  } as any,
  cardInner: {
    padding: 28,
    borderRadius: 24,
    overflow: "hidden",
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
    color: "rgba(255,255,255,0.3)",
    textTransform: "uppercase",
    letterSpacing: 2,
    marginBottom: 10,
  },
  input: {
    fontSize: 24,
    color: "rgba(255,255,255,0.9)",
    fontWeight: "300",
    paddingVertical: 6,
    minHeight: 40,
    letterSpacing: 0.3,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(255,255,255,0.08)",
    marginVertical: 24,
  },
  result: {
    fontSize: 30,
    fontWeight: "600",
    color: "#8b9cf7",
    minHeight: 40,
    letterSpacing: 0.3,
  },
  resultEmpty: {
    color: "rgba(255,255,255,0.1)",
  },
  hints: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 20,
    justifyContent: "center",
  },
  hint: {
    backgroundColor: "rgba(255,255,255,0.04)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  hintPressed: {
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  hintText: {
    fontSize: 12,
    color: "rgba(255,255,255,0.3)",
    fontWeight: "500",
  },
});
