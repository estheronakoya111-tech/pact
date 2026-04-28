import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInLeft,
  FadeInUp,
  ZoomIn,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming
} from 'react-native-reanimated';

const { width } = Dimensions.get('window');

export default function LandingPage() {
  const router = useRouter();
  const pulse = useSharedValue(0);
  const floating = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 2500 }), -1, true);
    floating.value = withRepeat(withTiming(1, { duration: 3000 }), -1, true);
  }, []);

  const animatedShieldStyle = useAnimatedStyle(() => {
    const scale = interpolate(pulse.value, [0, 1], [1, 1.25]);
    const opacity = interpolate(pulse.value, [0, 1], [0.4, 0]);
    return {
      transform: [{ scale }],
      opacity: opacity,
    };
  });

  const animatedTitleStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: interpolate(floating.value, [0, 1], [0, -8]) }],
    };
  });

  return (
    <View style={styles.container}>
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} /> 
      
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Animated.View style={[styles.pulseCircle, animatedShieldStyle]} />
          <Animated.View entering={ZoomIn.duration(1000)} style={styles.iconCircle}>
            <Ionicons name="shield-checkmark" size={44} color="#FFFFFF" />
          </Animated.View>
        </View>
        <Animated.Text entering={FadeInUp.delay(200)} style={styles.brandName}>P A C T</Animated.Text>
      </View>

      <View style={styles.content}>
        <Animated.View style={animatedTitleStyle}>
          <Animated.Text entering={FadeInUp.delay(400)} style={styles.mainTitle}>
            Create a secure{"\n"}agreement
          </Animated.Text>
        </Animated.View>
        
        <Animated.Text entering={FadeInUp.delay(500)} style={styles.duration}>
          Ready in under 2 minutes
        </Animated.Text>

        <Animated.View entering={FadeInUp.delay(600)} style={styles.glassCard}>
          <View style={styles.list}>
            {["No legal jargon required", "Shared instantly via WhatsApp", "Legally binding & encrypted"].map((item, index) => (
              <Animated.View 
                key={index} 
                entering={FadeInLeft.delay(700 + (index * 150))} 
                style={styles.listItem}
              >
                <View style={styles.checkWrapper}>
                   <Ionicons name="checkmark-sharp" size={12} color="#2D5BD0" />
                </View>
                <Text style={styles.listText}>{item}</Text>
              </Animated.View>
            ))}
          </View>
        </Animated.View>
      </View>

      <Animated.View entering={FadeInUp.delay(1300)} style={styles.footer}>
        <Pressable 
          style={({ pressed }) => [
            styles.button as any, 
            pressed ? { transform: [{ scale: 0.95 }], opacity: 0.9 } : {} 
          ]}
          onPress={() => router.push('/create')} 
        >
          <Text style={styles.buttonText}>Start New Agreement</Text>
        </Pressable>
        
        <View style={styles.encryptionInfo}>
          <Ionicons name="lock-closed" size={14} color="#10B981" />
          <Text style={styles.encryptionText}>Bank-level encryption</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FDFDFD', paddingHorizontal: 35 },
  glowTop: {
    position: 'absolute', top: -150, left: -50, width: 400, height: 400,
    borderRadius: 200, backgroundColor: 'rgba(45, 91, 208, 0.03)',
  },
  glowBottom: {
    position: 'absolute', bottom: -100, right: -100, width: 300, height: 300,
    borderRadius: 150, backgroundColor: 'rgba(16, 185, 129, 0.03)',
  },
  header: { marginTop: 90, alignItems: 'center' },
  iconContainer: { width: 120, height: 120, justifyContent: 'center', alignItems: 'center' },
  iconCircle: {
    width: 90, height: 90, backgroundColor: '#2D5BD0', borderRadius: 28,
    justifyContent: 'center', alignItems: 'center', zIndex: 2,
    shadowColor: "#2D5BD0",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 10,
  },
  pulseCircle: {
    position: 'absolute', width: 90, height: 90, borderRadius: 28,
    backgroundColor: '#2D5BD0', zIndex: 1,
  },
  brandName: { fontSize: 24, fontWeight: '800', color: '#2D5BD0', marginTop: 15, letterSpacing: 6 },
  content: { flex: 1, justifyContent: 'center' },
  mainTitle: { fontSize: 32, fontWeight: '800', color: '#111827', textAlign: 'center', lineHeight: 40 },
  duration: { fontSize: 16, color: '#6B7280', textAlign: 'center', marginTop: 12, marginBottom: 45 },
  glassCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 10,
  },
  list: { alignSelf: 'stretch' },
  listItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  checkWrapper: { 
    width: 24, height: 24, borderRadius: 8, backgroundColor: 'rgba(45, 91, 208, 0.1)', 
    justifyContent: 'center', alignItems: 'center' 
  },
  listText: { fontSize: 16, color: '#4B5563', marginLeft: 16, fontWeight: '500' },
  footer: { marginBottom: 60, alignItems: 'center' },
  button: { 
    backgroundColor: '#2D5BD0', width: '100%', paddingVertical: 20, 
    borderRadius: 18, alignItems: 'center', marginBottom: 25,
    shadowColor: "#2D5BD0",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700', letterSpacing: 0.5 },
  encryptionInfo: { flexDirection: 'row', alignItems: 'center' },
  encryptionText: { fontSize: 13, color: '#10B981', marginLeft: 6, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
});