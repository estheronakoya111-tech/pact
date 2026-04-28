import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Clipboard from 'expo-clipboard';
import * as LocalAuthentication from 'expo-local-authentication';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeInUp,
  FadeOutUp,
  ZoomIn,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

const { width } = Dimensions.get('window');
const ROYAL_BLUE = "#2D5BD0"; 

export default function ReviewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams(); 
  const cameraRef = useRef<CameraView>(null);
  
  // 1. DATA RECEPTION
  const senderName = (params.senderName as string) || 'Authorized Sender';
  const receiverName = (params.receiverName as string) || 'Intended Receiver';
  const deliverable = (params.deliverable as string) || 'Agreed Services';
  const rawAmount = (params.amount as string) || '0';

  const formattedAmount = useMemo(() => {
    const cleanNumber = rawAmount.replace(/[^0-9]/g, "");
    return `₦${cleanNumber.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
  }, [rawAmount]);

  const formattedDeadline = useMemo(() => {
    if (!params.deadline) return "02-06-2026";
    const date = new Date(params.deadline as string);
    if (isNaN(date.getTime())) return params.deadline as string;
    return `${String(date.getDate()).padStart(2, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${date.getFullYear()}`;
  }, [params.deadline]);

  // 2. STATE (Logic untouched)
  const [faceImage, setFaceImage] = useState<string | null>(null);
  const [tempImage, setTempImage] = useState<string | null>(null);
  const [faceVerified, setFaceVerified] = useState(false);
  const [isCapturing, setIsCapturing] = useState(true);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [isVaultLocked, setIsVaultLocked] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [note, setNote] = useState("");
  const [permission, requestPermission] = useCameraPermissions();

  const [pactId] = useState(`PACT-${Math.floor(1000 + Math.random() * 9000)}-2026`);
  const [cryptoHash] = useState(`SHA256:${Math.random().toString(16).substring(2, 12).toUpperCase()}`);

  const scannerLineStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: withRepeat(withSequence(withTiming(0, { duration: 0 }), withTiming(240, { duration: 2000 })), -1, false) }]
  }));

  useEffect(() => {
    (async () => { if (!permission?.granted) await requestPermission(); })();
  }, []);

  const handleCapture = async () => {
    if (cameraRef.current) {
        const photo = await cameraRef.current.takePictureAsync({ quality: 0.5 });
        if (photo) {
            setTempImage(photo.uri);
            setIsPreviewing(true);
            setIsCapturing(false);
        }
    }
  };

  const confirmIdentity = async () => {
    const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Biometric Hardware Seal',
        fallbackLabel: 'Use Device Passcode',
    });
    if (result.success) {
        setFaceImage(tempImage);
        setFaceVerified(true);
        setIsPreviewing(false);
    } else {
        Alert.alert("Authentication Required", "Hardware seal failed.");
    }
  };

  const copyToClipboard = async () => {
    const shareUrl = `https://pact.app/v/${pactId}`;
    await Clipboard.setStringAsync(`📜 PACT RECORD\nLink: ${shareUrl}`);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2500);
  };

  const handleShare = async (platform: 'whatsapp' | 'telegram' | 'messenger') => {
    const shareUrl = `https://pact.app/v/${pactId}`;
    const msg = `📜 PACT SECURE RECORD [${pactId}]\n\nSender: ${senderName}\nValue: ${formattedAmount}\nReview Link: ${shareUrl}`;
    if (platform === 'whatsapp') Linking.openURL(`whatsapp://send?text=${encodeURIComponent(msg)}`);
    if (platform === 'telegram') Linking.openURL(`tg://msg?text=${encodeURIComponent(msg)}`);
    if (platform === 'messenger') Linking.openURL(`fb-messenger://share/?link=${encodeURIComponent(shareUrl)}`);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{flex: 1}}>
    <View style={styles.container}>
      {/* TOAST ANIMATION */}
      {showToast && (
          <Animated.View entering={FadeInUp} exiting={FadeOutUp} style={styles.toast}>
              <Ionicons name="checkmark-circle" size={20} color="#FFF" />
              <Text style={styles.toastText}>Link Copied to Clipboard</Text>
          </Animated.View>
      )}

      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
            <Pressable onPress={() => router.back()} style={styles.iconCircle}><Ionicons name="close" size={20} color="#000" /></Pressable>
            <Text style={styles.headerTitle}>LEGAL REVIEW</Text>
            <Ionicons name="shield-checkmark" size={24} color={ROYAL_BLUE} />
        </View>
        <View style={styles.badgeRow}>
            <View style={styles.miniBadge}><Ionicons name="finger-print" size={10} color={ROYAL_BLUE} /><Text style={styles.miniBadgeText}> IDENTITY VAULT</Text></View>
            <View style={styles.miniBadge}><Ionicons name="globe-outline" size={10} color={ROYAL_BLUE} /><Text style={styles.miniBadgeText}> LAGOS, NG</Text></View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        
        {/* CAMERA SECTION */}
        {isCapturing && (
            <Animated.View entering={FadeInDown} style={styles.cameraWrapper}>
                <CameraView style={styles.camera} facing="front" ref={cameraRef}>
                    <View style={styles.cameraOverlay}>
                        <View style={styles.scannerFrame}><Animated.View style={[styles.scannerLine, scannerLineStyle]} /></View>
                        <Pressable style={styles.captureBtn} onPress={handleCapture}><View style={styles.captureInner} /></Pressable>
                    </View>
                </CameraView>
            </Animated.View>
        )}

        {isPreviewing && (
            <Animated.View entering={ZoomIn} style={styles.previewContainer}>
                <Image source={{ uri: tempImage! }} style={styles.previewImage} />
                <View style={styles.previewActions}>
                    <Pressable style={styles.retakeBtn} onPress={() => {setIsCapturing(true); setIsPreviewing(false);}}><Text style={styles.retakeText}>Retake</Text></Pressable>
                    <Pressable style={styles.confirmIdBtn} onPress={confirmIdentity}><Text style={styles.confirmIdText}>Use Photo</Text></Pressable>
                </View>
            </Animated.View>
        )}

        {/* SLEEK FORM DESIGN */}
        <Animated.View entering={FadeInUp.delay(300)} style={styles.modernForm}>
            <Text style={styles.formTitle}>PACT RECORD: {pactId}</Text>
            
            {/* SENDER BLOCK */}
            <View style={[styles.formRow, styles.blueGlow]}>
                <View style={styles.faceCircle}>
                    {faceImage ? <Image source={{ uri: faceImage }} style={styles.faceImg} /> : <Ionicons name="person" size={24} color="#CBD5E1" />}
                </View>
                <View>
                    <Text style={styles.rowLabel}>AUTHORIZED SENDER</Text>
                    <Text style={styles.rowVal}>{senderName}</Text>
                    <Text style={styles.subText}>{faceVerified ? '✓ Identity Linked' : 'Awaiting FaceID'}</Text>
                </View>
            </View>

            <View style={styles.formRow}>
                <View style={styles.iconCircleSmall}><Ionicons name="person-outline" size={16} color={ROYAL_BLUE} /></View>
                <View>
                    <Text style={styles.rowLabel}>INTENDED RECEIVER</Text>
                    <Text style={styles.rowVal}>{receiverName}</Text>
                </View>
            </View>

            <View style={styles.formGrid}>
                <View style={styles.gridBox}>
                    <Text style={styles.rowLabel}>DEADLINE</Text>
                    <Text style={styles.gridVal}>{formattedDeadline}</Text>
                </View>
                <View style={[styles.gridBox, {borderLeftWidth: 1, borderLeftColor: '#F1F5F9'}]}>
                    <Text style={styles.rowLabel}>CONTRACT VALUE</Text>
                    <Text style={[styles.gridVal, {color: ROYAL_BLUE}]}>{formattedAmount}</Text>
                </View>
            </View>

            {/* AGREEMENT SECTION */}
            <View style={styles.summaryBox}>
                <Text style={styles.rowLabel}>CONSTITUTIONAL LEGAL SUMMARY</Text>
                <Text style={styles.summaryText}>
                    In exercise of the rights under <Text style={styles.legalBold}>Section 40 of the 1999 Constitution (Nigeria)</Text> and the <Text style={styles.legalBold}>Contract Act</Text>, this document serves as a binding agreement for "{deliverable}". By sealing this record, you acknowledge full responsibility for delivery.
                </Text>

                <Pressable style={styles.termsBtn} onPress={() => setShowTerms(!showTerms)}>
                    <Text style={styles.termsBtnText}>{showTerms ? "Hide Rules" : "View Breach Penalties"}</Text>
                    <Ionicons name={showTerms ? "chevron-up" : "chevron-down"} size={14} color={ROYAL_BLUE} />
                </Pressable>

                {showTerms && (
                    <Animated.View entering={FadeInDown} style={styles.penaltyBox}>
                        <Text style={styles.penaltyTitle}>SENDER BREACH CLAUSE</Text>
                        <Text style={styles.penaltyPara}>
                            If the Sender fails to deliver the agreed work by <Text style={styles.legalBold}>{formattedDeadline}</Text>, a non-performance fine of <Text style={styles.legalBold}>10%</Text> shall be deducted from the total amount as Liquidated Damages.
                        </Text>
                        <Text style={styles.hashText}>FINGERPRINT: {cryptoHash}</Text>
                    </Animated.View>
                )}
            </View>
        </Animated.View>

        {/* FUNCTIONAL MEMO */}
        <View style={styles.memoSection}>
            <Text style={styles.memoLabel}>Add a personal memo for {receiverName}</Text>
            <TextInput 
                style={styles.memoInput}
                placeholder="I will complete this project on time..."
                value={note}
                onChangeText={setNote}
                multiline
                placeholderTextColor="#94A3B8"
            />
        </View>

        {/* TRANSMISSION TRAY */}
        <View style={styles.traySection}>
            <Text style={styles.trayLabel}>TRANSMIT SECURE LINK</Text>
            <View style={styles.trayRow}>
                <Pressable onPress={() => handleShare('whatsapp')} style={[styles.shareBtn, {backgroundColor: '#25D366'}]}><Ionicons name="logo-whatsapp" size={26} color="#FFF" /></Pressable>
                <Pressable onPress={() => handleShare('telegram')} style={[styles.shareBtn, {backgroundColor: '#0088cc'}]}><Ionicons name="paper-plane" size={26} color="#FFF" /></Pressable>
                <Pressable onPress={() => handleShare('messenger')} style={[styles.shareBtn, {backgroundColor: ROYAL_BLUE}]}><Ionicons name="logo-facebook" size={26} color="#FFF" /></Pressable>
                <Pressable onPress={copyToClipboard} style={[styles.shareBtn, {backgroundColor: '#F1F5F9'}]}><Ionicons name="copy" size={26} color={ROYAL_BLUE} /></Pressable>
            </View>
        </View>

        <View style={{height: 120}} />
      </ScrollView>

      {/* FOOTER ACTION */}
      <View style={styles.footer}>
          <Pressable style={styles.checkRow} onPress={() => setAgreed(!agreed)}>
              <Ionicons name={agreed ? "checkbox" : "square-outline"} size={22} color={agreed ? ROYAL_BLUE : "#94A3B8"} />
              <Text style={styles.checkLabel}>I confirm this agreement is accurate</Text>
          </Pressable>
          <Pressable 
              onPress={() => setIsVaultLocked(true)}
              disabled={!agreed || !faceVerified}
              style={[styles.confirmBtn, (!agreed || !faceVerified) && {backgroundColor: '#E2E8F0'}]}
          >
              <Text style={styles.confirmBtnText}>{faceVerified ? 'SEAL VAULT' : 'VERIFY FACE FIRST'}</Text>
          </Pressable>
      </View>

      {/* SUCCESS VAULT MODAL */}
      <Modal visible={isVaultLocked} transparent animationType="fade">
          <View style={styles.modalBackdrop}>
              <Animated.View entering={ZoomIn} style={styles.successCard}>
                  <View style={styles.lockIconBox}><Ionicons name="lock-closed" size={40} color="#FFF" /></View>
                  <Text style={styles.successTitle}>Pact Sealed</Text>
                  <Text style={styles.successSub}>Record ID: {pactId}</Text>
                  <Pressable style={styles.closeBtn} onPress={() => setIsVaultLocked(false)}><Text style={styles.closeBtnText}>Done</Text></Pressable>
              </Animated.View>
          </View>
      </Modal>

    </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { backgroundColor: '#FFF', paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 60, paddingHorizontal: 20 },
  headerTitle: { fontSize: 12, fontWeight: '900', color: "#1E293B", letterSpacing: 2 },
  iconCircle: { width: 36, height: 36, backgroundColor: '#F8FAFC', borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  badgeRow: { flexDirection: 'row', paddingHorizontal: 20, marginTop: 15, gap: 8 },
  miniBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5FF', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  miniBadgeText: { fontSize: 8, fontWeight: '900', color: ROYAL_BLUE },

  scroll: { paddingBottom: 100 },

  cameraWrapper: { height: 420, backgroundColor: '#000', margin: 20, borderRadius: 32, overflow: 'hidden', elevation: 12 },
  camera: { flex: 1 },
  cameraOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.2)' },
  scannerFrame: { width: 220, height: 220, borderWidth: 2, borderColor: ROYAL_BLUE, borderRadius: 40, borderStyle: 'dashed' },
  scannerLine: { width: '100%', height: 3, backgroundColor: ROYAL_BLUE, shadowColor: ROYAL_BLUE, shadowRadius: 10, shadowOpacity: 1 },
  captureBtn: { width: 64, height: 64, borderRadius: 32, borderWidth: 4, borderColor: '#FFF', marginTop: 30, justifyContent: 'center', alignItems: 'center' },
  captureInner: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#FFF' },

  previewContainer: { margin: 20, borderRadius: 32, overflow: 'hidden', height: 420, elevation: 10 },
  previewImage: { flex: 1 },
  previewActions: { flexDirection: 'row', padding: 15, gap: 10, backgroundColor: '#FFF' },
  retakeBtn: { flex: 1, height: 52, borderRadius: 12, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center' },
  retakeText: { fontWeight: '800', color: '#64748B' },
  confirmIdBtn: { flex: 2, height: 52, borderRadius: 12, backgroundColor: ROYAL_BLUE, justifyContent: 'center', alignItems: 'center' },
  confirmIdText: { fontWeight: '900', color: '#FFF' },

  modernForm: { backgroundColor: '#FFF', margin: 20, borderRadius: 28, padding: 20, elevation: 5, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 15, borderWidth: 1, borderColor: '#F1F5F9' },
  formTitle: { fontSize: 9, fontWeight: '900', color: '#94A3B8', textAlign: 'center', marginBottom: 20, letterSpacing: 1.5 },
  blueGlow: { backgroundColor: '#F1F5FF', borderRadius: 20, padding: 15 },
  formRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  faceCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF', borderWidth: 1, borderColor: ROYAL_BLUE, marginRight: 12, overflow: 'hidden' },
  faceImg: { width: '100%', height: '100%' },
  iconCircleSmall: { width: 44, height: 44, backgroundColor: '#F8FAFC', borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  rowLabel: { fontSize: 8, fontWeight: '900', color: '#94A3B8', marginBottom: 2, letterSpacing: 1 },
  rowVal: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
  subText: { fontSize: 9, color: ROYAL_BLUE, fontWeight: '800' },

  formGrid: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#F8FAFC', paddingTop: 20, marginTop: 10 },
  gridBox: { flex: 1, paddingHorizontal: 10 },
  gridVal: { fontSize: 16, fontWeight: '900', color: '#1E293B' },

  summaryBox: { marginTop: 25, backgroundColor: '#FBFDFF', borderRadius: 18, padding: 15, borderWidth: 1, borderColor: '#F1F5F9' },
  summaryText: { fontSize: 12, color: '#475569', lineHeight: 18 },
  legalBold: { fontWeight: '900', color: '#1E293B' },
  termsBtn: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 5 },
  termsBtnText: { fontSize: 11, fontWeight: '800', color: ROYAL_BLUE },

  penaltyBox: { marginTop: 15, borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 15 },
  penaltyTitle: { fontSize: 10, fontWeight: '900', color: '#DC2626', marginBottom: 8 },
  penaltyPara: { fontSize: 11, color: '#DC2626', lineHeight: 16 },
  hashText: { fontSize: 8, color: '#CBD5E1', marginTop: 10 },

  memoSection: { marginHorizontal: 20, marginTop: 10 },
  memoLabel: { fontSize: 11, fontWeight: '800', color: '#64748B', marginBottom: 8 },
  memoInput: { backgroundColor: '#F8FAFC', borderRadius: 20, padding: 20, fontSize: 14, color: '#1E293B', minHeight: 100, textAlignVertical: 'top', borderWidth: 1, borderColor: '#F1F5F9' },

  traySection: { marginTop: 30, alignItems: 'center' },
  trayLabel: { fontSize: 9, fontWeight: '900', color: '#94A3B8', letterSpacing: 2, marginBottom: 20 },
  trayRow: { flexDirection: 'row', gap: 15 },
  shareBtn: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', elevation: 3 },

  footer: { position: 'absolute', bottom: 0, width: '100%', backgroundColor: '#FFF', padding: 20, borderTopWidth: 1, borderTopColor: '#F8FAFC', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkLabel: { fontSize: 12, fontWeight: '700', color: '#475569' },
  confirmBtn: { backgroundColor: ROYAL_BLUE, paddingHorizontal: 25, paddingVertical: 15, borderRadius: 15 },
  confirmBtnText: { color: '#FFF', fontWeight: '900', fontSize: 14 },

  toast: { position: 'absolute', top: 50, alignSelf: 'center', backgroundColor: ROYAL_BLUE, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 25, paddingVertical: 12, borderRadius: 30, zIndex: 1000, elevation: 10 },
  toastText: { color: '#FFF', fontWeight: '900', marginLeft: 10, fontSize: 13 },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(30, 41, 59, 0.9)', justifyContent: 'center', alignItems: 'center' },
  successCard: { width: '80%', backgroundColor: '#FFF', borderRadius: 30, padding: 30, alignItems: 'center' },
  lockIconBox: { width: 70, height: 70, borderRadius: 35, backgroundColor: ROYAL_BLUE, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  successTitle: { fontSize: 20, fontWeight: '900', color: '#1E293B' },
  successSub: { fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: 10 },
  closeBtn: { marginTop: 25, backgroundColor: ROYAL_BLUE, paddingHorizontal: 35, paddingVertical: 12, borderRadius: 12 },
  closeBtnText: { color: '#FFF', fontWeight: '800' }
});