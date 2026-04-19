import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../../../services/authService';
import { useAuthStore } from '../../../stores/authStore';

// Liste simplifiée des nationalités (ISO 3166-1 alpha-3)
const NATIONALITIES = [
  { label: 'Française',        code: 'FRA' },
  { label: 'Belge',            code: 'BEL' },
  { label: 'Suisse',           code: 'CHE' },
  { label: 'Canadienne',       code: 'CAN' },
  { label: 'Marocaine',        code: 'MAR' },
  { label: 'Algérienne',       code: 'DZA' },
  { label: 'Tunisienne',       code: 'TUN' },
  { label: 'Sénégalaise',      code: 'SEN' },
  { label: 'Ivoirienne',       code: 'CIV' },
  { label: 'Camerounaise',     code: 'CMR' },
  { label: 'Congolaise (RDC)', code: 'COD' },
  { label: 'Malgache',         code: 'MDG' },
  { label: 'Américaine',       code: 'USA' },
  { label: 'Britannique',      code: 'GBR' },
  { label: 'Espagnole',        code: 'ESP' },
  { label: 'Italienne',        code: 'ITA' },
  { label: 'Autre',            code: 'XXX' },
];

export default function RegisterStep1() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState(''); // Format saisi : DD/MM/YYYY
  const [nationality, setNationality] = useState('');
  const [showNationalityPicker, setShowNationalityPicker] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const setUser = useAuthStore((state) => state.setUser);

  const validatePassword = (pwd: string): string | null => {
    if (pwd.length < 12)           return 'Le mot de passe doit faire au moins 12 caractères.';
    if (!/[A-Z]/.test(pwd))        return 'Le mot de passe doit contenir au moins une majuscule.';
    if (!/[a-z]/.test(pwd))        return 'Le mot de passe doit contenir au moins une minuscule.';
    if (!/[0-9]/.test(pwd))        return 'Le mot de passe doit contenir au moins un chiffre.';
    if (!/[^A-Za-z0-9]/.test(pwd)) return 'Le mot de passe doit contenir au moins un caractère spécial.';
    return null;
  };

  const parseDateOfBirth = (input: string): string | null => {
    // Accepte DD/MM/YYYY → convertit en YYYY-MM-DD
    const parts = input.replace(/[^0-9]/g, '');
    if (parts.length !== 8) return null;
    const dd   = parts.slice(0, 2);
    const mm   = parts.slice(2, 4);
    const yyyy = parts.slice(4, 8);
    const d = new Date(`${yyyy}-${mm}-${dd}`);
    if (isNaN(d.getTime())) return null;
    // Vérifier âge minimum : 16 ans
    const minAge = new Date();
    minAge.setFullYear(minAge.getFullYear() - 16);
    if (d > minAge) return 'age_too_young';
    return `${yyyy}-${mm}-${dd}`;
  };

  const formatPhoneInput = (text: string) => {
    // Garde uniquement chiffres, +, espaces
    return text.replace(/[^0-9+\s]/g, '');
  };

  const handleDateInput = (text: string) => {
    // Formatte automatiquement en DD/MM/YYYY
    const digits = text.replace(/[^0-9]/g, '');
    let formatted = digits;
    if (digits.length >= 3 && digits.length <= 4) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    } else if (digits.length >= 5) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
    }
    setDateOfBirth(formatted);
  };

  const handleNext = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      alert('Veuillez entrer votre prénom et nom.');
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      alert('Veuillez entrer une adresse email valide.');
      return;
    }
    const pwdError = validatePassword(password);
    if (pwdError) {
      alert(pwdError);
      return;
    }
    if (password !== repeatPassword) {
      alert('Les mots de passe ne correspondent pas.');
      return;
    }

    // Validation date de naissance (optionnelle mais si renseignée, doit être valide)
    let isoDateOfBirth: string | undefined;
    if (dateOfBirth.length > 0) {
      const parsed = parseDateOfBirth(dateOfBirth);
      if (!parsed) {
        alert('Date de naissance invalide. Format attendu : JJ/MM/AAAA');
        return;
      }
      if (parsed === 'age_too_young') {
        alert("Vous devez avoir au moins 16 ans pour créer un compte.");
        return;
      }
      isoDateOfBirth = parsed;
    }

    setLoading(true);
    const { success, user, error } = await authService.signUp(
      email,
      password,
      firstName.trim(),
      lastName.trim(),
      {
        phone: phone.trim() || undefined,
        dateOfBirth: isoDateOfBirth,
        nationality: nationality || undefined,
      },
    );
    setLoading(false);

    if (success) {
      setUser(user as any);
      router.push('/register/step-2');
    } else {
      alert(error || "Une erreur est survenue lors de l'inscription.");
    }
  };

  const selectedNat = NATIONALITIES.find(n => n.code === nationality);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          className="flex-1 px-8"
          contentContainerStyle={{ paddingTop: 32, paddingBottom: 48 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity className="mb-6 self-start p-2 -ml-2" onPress={() => router.back()}>
            <Text className="text-primary font-bold text-[17px]">← Retour</Text>
          </TouchableOpacity>

          <View className="mb-8">
            <Text className="font-title text-[34px] leading-tight font-bold text-gray-900 mb-2">
              Créons votre compte
            </Text>
            <Text className="font-body text-gray-500 text-base">
              Ces informations nous permettent de personnaliser votre expérience et sécuriser vos documents de voyage.
            </Text>
          </View>

          {/* ── Identité ─────────────────────────────────── */}
          <Text className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3 mt-2">
            Identité
          </Text>

          <View className="flex-row space-x-3 mb-4">
            <View className="flex-1">
              <Text className="text-gray-700 font-bold mb-2 px-1">Prénom *</Text>
              <TextInput
                className="w-full h-[56px] bg-white border border-gray-200 rounded-2xl px-4 text-gray-900 font-body text-base"
                placeholder="Marie"
                placeholderTextColor="#9CA3AF"
                value={firstName}
                onChangeText={setFirstName}
                autoCapitalize="words"
              />
            </View>
            <View className="flex-1">
              <Text className="text-gray-700 font-bold mb-2 px-1">Nom *</Text>
              <TextInput
                className="w-full h-[56px] bg-white border border-gray-200 rounded-2xl px-4 text-gray-900 font-body text-base"
                placeholder="Chen"
                placeholderTextColor="#9CA3AF"
                value={lastName}
                onChangeText={setLastName}
                autoCapitalize="words"
              />
            </View>
          </View>

          {/* Date de naissance */}
          <View className="mb-4">
            <Text className="text-gray-700 font-bold mb-2 px-1">
              Date de naissance
              <Text className="text-gray-400 font-normal"> (optionnel)</Text>
            </Text>
            <TextInput
              className="w-full h-[56px] bg-white border border-gray-200 rounded-2xl px-4 text-gray-900 font-body text-base"
              placeholder="JJ/MM/AAAA"
              placeholderTextColor="#9CA3AF"
              value={dateOfBirth}
              onChangeText={handleDateInput}
              keyboardType="number-pad"
              maxLength={10}
            />
          </View>

          {/* Nationalité */}
          <View className="mb-4">
            <Text className="text-gray-700 font-bold mb-2 px-1">
              Nationalité
              <Text className="text-gray-400 font-normal"> (optionnel)</Text>
            </Text>
            <TouchableOpacity
              className="w-full h-[56px] bg-white border border-gray-200 rounded-2xl px-4 flex-row items-center justify-between"
              onPress={() => setShowNationalityPicker(!showNationalityPicker)}
            >
              <Text className={selectedNat ? 'text-gray-900 font-body text-base' : 'text-gray-400 font-body text-base'}>
                {selectedNat ? selectedNat.label : 'Sélectionnez votre nationalité'}
              </Text>
              <Ionicons name={showNationalityPicker ? 'chevron-up' : 'chevron-down'} size={18} color="#9CA3AF" />
            </TouchableOpacity>
            {showNationalityPicker && (
              <View className="bg-white border border-gray-200 rounded-2xl mt-1 overflow-hidden shadow-md">
                {NATIONALITIES.map((nat) => (
                  <TouchableOpacity
                    key={nat.code}
                    className={`px-4 py-3 border-b border-gray-50 ${nationality === nat.code ? 'bg-orange-50' : ''}`}
                    onPress={() => {
                      setNationality(nat.code);
                      setShowNationalityPicker(false);
                    }}
                  >
                    <Text className={`font-body text-base ${nationality === nat.code ? 'text-primary font-bold' : 'text-gray-700'}`}>
                      {nat.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* ── Contact ──────────────────────────────────── */}
          <Text className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3 mt-4">
            Contact
          </Text>

          <View className="mb-4">
            <Text className="text-gray-700 font-bold mb-2 px-1">Email *</Text>
            <TextInput
              className="w-full h-[56px] bg-white border border-gray-200 rounded-2xl px-4 text-gray-900 font-body text-base"
              placeholder="marie.chen@exemple.com"
              placeholderTextColor="#9CA3AF"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View className="mb-4">
            <Text className="text-gray-700 font-bold mb-2 px-1">
              Téléphone
              <Text className="text-gray-400 font-normal"> (optionnel)</Text>
            </Text>
            <TextInput
              className="w-full h-[56px] bg-white border border-gray-200 rounded-2xl px-4 text-gray-900 font-body text-base"
              placeholder="+33 6 12 34 56 78"
              placeholderTextColor="#9CA3AF"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={(t) => setPhone(formatPhoneInput(t))}
            />
          </View>

          {/* ── Sécurité ─────────────────────────────────── */}
          <Text className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3 mt-4">
            Sécurité
          </Text>

          <View className="mb-4">
            <Text className="text-gray-700 font-bold mb-2 px-1">Mot de passe *</Text>
            <View className="relative">
              <TextInput
                className="w-full h-[56px] bg-white border border-gray-200 rounded-2xl px-4 pr-12 text-gray-900 font-body text-base"
                placeholder="12 caractères minimum"
                secureTextEntry={!showPassword}
                placeholderTextColor="#9CA3AF"
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity
                className="absolute right-4 top-4"
                onPress={() => setShowPassword(!showPassword)}
              >
                <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={22} color="#9CA3AF" />
              </TouchableOpacity>
            </View>
            <Text className="text-gray-400 text-xs mt-1 px-1">
              12 caractères min · une majuscule · un chiffre · un caractère spécial
            </Text>
          </View>

          <View className="mb-8">
            <Text className="text-gray-700 font-bold mb-2 px-1">Répéter le mot de passe *</Text>
            <TextInput
              className="w-full h-[56px] bg-white border border-gray-200 rounded-2xl px-4 text-gray-900 font-body text-base"
              placeholder="••••••••"
              secureTextEntry
              placeholderTextColor="#9CA3AF"
              value={repeatPassword}
              onChangeText={setRepeatPassword}
            />
          </View>

          <TouchableOpacity
            className={`w-full h-[60px] rounded-full items-center justify-center shadow-md active:opacity-80 ${
              (!email || !password || password !== repeatPassword || loading)
                ? 'bg-primary/50'
                : 'bg-primary'
            }`}
            onPress={handleNext}
            disabled={!email || !password || password !== repeatPassword || loading}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-bold text-lg font-body">Étape suivante →</Text>
            )}
          </TouchableOpacity>

          <Text className="text-center text-gray-400 text-xs mt-4 leading-5">
            * Champs obligatoires. Les champs optionnels améliorent la sécurité de vos documents de voyage.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
