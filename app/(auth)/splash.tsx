import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

export default function SplashScreen() {
  const router = useRouter();

  useEffect(() => {
    // Exactement 2s d'attente avant la redirection
    const timer = setTimeout(() => {
      router.replace('/(auth)/onboarding');
    }, 2000);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <LinearGradient
      colors={['#FF6B35', '#1B4F72']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      className="flex-1 items-center justify-center relative"
    >
      <Text className="text-5xl font-title text-white font-bold tracking-widest relative z-10 shadow-lg">
        TravelFlow
      </Text>
      <Text className="text-secondary font-title font-medium mt-2 text-2xl tracking-wider absolute bottom-12 uppercase drop-shadow-md">
        AI
      </Text>
    </LinearGradient>
  );
}
