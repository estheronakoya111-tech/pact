import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Groq from "groq-sdk";
import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import Animated, {
  FadeIn,
  FadeInLeft,
  FadeInRight,
  FadeInUp
} from 'react-native-reanimated';

// 1. DATA STRUCTURE
interface AgreementData {
  partyA: string;
  partyB: string;
  amount: string;
  deliverable: string;
  deadline: string;
  missingField: "partyB" | "amount" | "deliverable" | "deadline" | "none";
  aiQuestion: string;
}

const GROQ_API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY; 
const client = new Groq({ apiKey: GROQ_API_KEY, dangerouslyAllowBrowser: true });

const CURRENCIES = [
  { id: 'NGN', sym: '₦', label: 'Naira' },
  { id: 'USD', sym: '$', label: 'Dollar' },
];

export default function CreateScreen() {
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);
  
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedCurr, setSelectedCurr] = useState(CURRENCIES[0]);
  
  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [senderAddress, setSenderAddress] = useState("");

  const [chat, setChat] = useState<{role: 'ai' | 'user', message: string}[]>([
    { role: 'ai', message: "Hi! I'm your PACT assistant. Describe your deal in plain English and I'll handle the legal structure." }
  ]);

  const [pactData, setPactData] = useState<Partial<AgreementData>>({
    partyA: "You", partyB: "", amount: "", deliverable: "", deadline: "", missingField: "partyB"
  });

  const completionWidth = useMemo(() => {
    if (pactData.missingField === "none") return "100%";
    const steps = ["partyB", "amount", "deliverable", "deadline"];
    const currentIndex = steps.indexOf(pactData.missingField || "partyB");
    const percentage = (currentIndex / steps.length) * 100;
    return `${percentage}%`;
  }, [pactData.missingField]);

  const runAI = async () => {
    if (!inputText) return;
    const userMsg = inputText;
    setChat(prev => [...prev, { role: 'user', message: userMsg }]);
    setInputText("");
    setLoading(true);
    
    try {
      const chatCompletion = await client.chat.completions.create({
        messages: [
          {
            role: "system",
            content: `You are a professional legal assistant. Return ONLY raw JSON. 
            MANDATORY: When asking for partyB (The Other Person), you MUST ask for their "Full Legal Name" to ensure validity. 
            Format: {"partyA": "You", "partyB": "...", "amount": "...", "deliverable": "...", "deadline": "...", "missingField": "partyB|amount|deliverable|deadline|none", "aiQuestion": "..."}`
          },
          {
            role: "user",
            content: `Current Agreement State: ${JSON.stringify(pactData)}. User Input: "${userMsg}". Selected Currency: ${selectedCurr.sym}.`
          }
        ],
        model: "llama-3.3-70b-versatile",
        response_format: { type: "json_object" }
      });

      const jsonText = chatCompletion.choices[0].message.content || "{}";
      const resultData: AgreementData = JSON.parse(jsonText);
      
      setPactData(resultData);
      setChat(prev => [...prev, { 
        role: 'ai', 
        message: resultData.missingField === "none" 
          ? "Terms finalized. Please provide your legal details below to complete the PACT." 
          : resultData.aiQuestion 
      }]);

    } catch (e) {
      console.error("Groq Error:", e);
      setChat(prev => [...prev, { 
        role: 'ai', 
        message: "Network signal is a bit weak. Let me try that again for you." 
      }]);
    } finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 300);
    }
  };

  // 2. NAVIGATION LOGIC (Connecting to review.tsx)
  const handleFinalize = () => {
    if (!senderName || !senderPhone || !senderAddress) {
      Alert.alert("Incomplete Details", "Please fill in all your legal details to justify the PACT evidence.");
      return;
    }

    router.push({
      pathname: "/review",
      params: {
        amount: `${selectedCurr.sym}${pactData.amount}`,
        senderName: senderName,
        receiverName: pactData.partyB, // Extracted by AI
        deliverable: pactData.deliverable,
        deadline: pactData.deadline,
        senderAddress: senderAddress
      }
    });
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      style={styles.container}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color="#1E293B" />
        </Pressable>
        <View style={styles.currencyTray}>
          {CURRENCIES.map((c) => (
            <Pressable key={c.id} onPress={() => setSelectedCurr(c)} style={[styles.currBtn, selectedCurr.id === c.id && styles.currActive]}>
              <Text style={[styles.currText, selectedCurr.id === c.id && styles.currTextActive]}>{c.sym}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.headerTitle}>New Agreement</Text>
      </View>

      <View style={styles.progressBarContainer}>
        <Animated.View style={[styles.progressBar, { width: completionWidth as any }]} />
      </View>

      <ScrollView 
        ref={scrollRef} 
        contentContainerStyle={styles.scroll} 
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {chat.map((item, index) => (
          <Animated.View 
            key={index} 
            entering={item.role === 'ai' ? FadeInLeft.duration(300) : FadeInRight.duration(300)} 
            style={[styles.bubble, item.role === 'ai' ? styles.aiBubble : styles.userBubble]}
          >
            {item.role === 'ai' && (
              <View style={styles.aiTag}>
                <Ionicons name="shield-checkmark" size={10} color="#2D5BD0" />
                <Text style={styles.aiTagText}>PACTA AI</Text>
              </View>
            )}
            <Text style={item.role === 'ai' ? styles.aiText : styles.userText}>{item.message}</Text>
          </Animated.View>
        ))}

        {loading && (
          <Animated.View entering={FadeIn.duration(300)} style={styles.loadingRow}>
            <ActivityIndicator size="small" color="#2D5BD0" />
            <Text style={styles.loadingText}> Structuring PACT...</Text>
          </Animated.View>
        )}

        {(pactData.partyB || pactData.amount) && (
          <Animated.View entering={FadeInUp.duration(400)} style={styles.termsCard}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardHeader}>EXTRACTED TERMS</Text>
              <Ionicons name="briefcase" size={14} color="#2D5BD0" />
            </View>
            {[
              { label: 'Other Person', val: pactData.partyB || "...", icon: 'person' },
              { 
                label: 'Amount', 
                val: pactData.amount ? `${selectedCurr.sym}${pactData.amount}` : "...", 
                bold: true, 
                icon: 'cash' 
              },
              { label: 'Deliverable', val: pactData.deliverable || "...", icon: 'document-text' },
              { label: 'Deadline', val: pactData.deadline || "...", icon: 'calendar' },
            ].map((item, i) => (
              <View key={i} style={styles.row}>
                <View style={styles.labelGroup}>
                  <Ionicons name={item.icon as any} size={14} color="#94A3B8" />
                  <Text style={styles.label}> {item.label}</Text>
                </View>
                <Text style={[styles.val, item.bold && styles.boldAmount]}>{item.val}</Text>
              </View>
            ))}
          </Animated.View>
        )}

        {pactData.missingField === "none" && (
          <Animated.View entering={FadeInUp.duration(500)} style={styles.identityContainer}>
            <Text style={styles.idTitle}>SENDER VERIFICATION</Text>
            <TextInput style={styles.idInput} placeholder="Your Full Legal Name" value={senderName} onChangeText={setSenderName} placeholderTextColor="#94A3B8" />
            <TextInput style={styles.idInput} placeholder="Phone Number" keyboardType="phone-pad" value={senderPhone} onChangeText={setSenderPhone} placeholderTextColor="#94A3B8" />
            <TextInput style={styles.idInput} placeholder="Physical Address" value={senderAddress} onChangeText={setSenderAddress} placeholderTextColor="#94A3B8" />
            <Pressable style={styles.verifyBtn} onPress={handleFinalize}>
              <Text style={styles.verifyText}>Finalize</Text>
              <Ionicons name="checkmark-circle" size={18} color="#fff" />
            </Pressable>
          </Animated.View>
        )}
      </ScrollView>

      {pactData.missingField !== "none" && (
        <View style={styles.footer}>
          <View style={styles.inputArea}>
            <TextInput 
              style={styles.textInput} 
              placeholder="Tell PACT about your deal..." 
              value={inputText} 
              onChangeText={setInputText} 
              multiline 
              placeholderTextColor="#94A3B8" 
              blurOnSubmit={false}
            />
            <Pressable onPress={runAI} style={styles.sendIcon}>
              {loading ? <ActivityIndicator size="small" color="#2D5BD0" /> : <Ionicons name="send" size={20} color="#2D5BD0" />}
            </Pressable>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 60, paddingHorizontal: 20, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', backgroundColor: '#fff' },
  headerTitle: { fontSize: 16, fontWeight: '900', color: '#2D5BD0' },
  currencyTray: { flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: 10, padding: 3 },
  currBtn: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8 },
  currActive: { backgroundColor: '#FFFFFF', elevation: 2 },
  currText: { fontWeight: '700', color: '#94A3B8', fontSize: 13 },
  currTextActive: { color: '#2D5BD0' },
  backBtn: { padding: 5 },
  progressBarContainer: { height: 3, width: '100%', backgroundColor: '#F8FAFC' },
  progressBar: { height: '100%', backgroundColor: '#2D5BD0' },
  scroll: { padding: 20 },
  bubble: { padding: 18, borderRadius: 24, maxWidth: '85%', marginBottom: 15 },
  aiBubble: { backgroundColor: '#F8FAFC', borderBottomLeftRadius: 4, alignSelf: 'flex-start', borderWidth: 1, borderColor: '#E2E8F0' },
  userBubble: { backgroundColor: '#2D5BD0', borderBottomRightRadius: 4, alignSelf: 'flex-end' },
  aiTag: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  aiTagText: { fontSize: 9, fontWeight: '900', color: '#2D5BD0', letterSpacing: 0.8 },
  aiText: { fontSize: 15, color: '#334155', lineHeight: 22, fontWeight: '500' },
  userText: { fontSize: 15, color: '#FFFFFF', lineHeight: 22 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 25, paddingLeft: 10 },
  loadingText: { fontSize: 13, color: '#94A3B8', fontWeight: '600', marginLeft: 10 },
  termsCard: { backgroundColor: '#FFFFFF', borderRadius: 28, padding: 24, borderWidth: 1, borderColor: '#D1E0FF', elevation: 8, shadowColor: '#2D5BD0', shadowOpacity: 0.05, shadowRadius: 20, marginBottom: 25 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  cardHeader: { fontSize: 11, fontWeight: '900', color: '#94A3B8', letterSpacing: 1.5 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  labelGroup: { flexDirection: 'row', alignItems: 'center' },
  label: { fontSize: 14, color: '#64748B', fontWeight: '500' },
  val: { fontSize: 14, color: '#1E293B', fontWeight: '700' },
  boldAmount: { fontSize: 18, color: '#2D5BD0', fontWeight: '900' },
  identityContainer: { backgroundColor: '#F8FAFC', borderRadius: 30, padding: 26, borderWidth: 1, borderColor: '#2D5BD0', marginBottom: 30 },
  idTitle: { fontSize: 12, fontWeight: '900', color: '#2D5BD0', letterSpacing: 1, marginBottom: 20 },
  idInput: { backgroundColor: '#fff', borderRadius: 15, padding: 18, marginBottom: 12, borderWidth: 1, borderColor: '#E2E8F0', fontSize: 15, color: '#1E293B' },
  verifyBtn: { backgroundColor: '#2D5BD0', padding: 20, borderRadius: 18, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 10 },
  verifyText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  footer: { paddingHorizontal: 20, paddingBottom: Platform.OS === 'ios' ? 40 : 20, paddingTop: 10, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  inputArea: { flexDirection: 'row', backgroundColor: '#F8FAFC', borderRadius: 24, paddingHorizontal: 20, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
  textInput: { flex: 1, paddingVertical: 15, fontSize: 16, maxHeight: 100, color: '#1E293B' },
  sendIcon: { marginLeft: 10 }
});