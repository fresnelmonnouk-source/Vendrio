import React, { useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { CaretDown, CaretUp, Check } from 'phosphor-react-native';
import { authService } from '../../../services/authService';
import { useAuthStore } from '../../../stores/authStore';
import { Screen, Txt, Button, Input, BackButton, StepBar, useTheme } from '../../../components/ui';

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
  const { c, accentText } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState(''); // Format saisi : DD/MM/YYYY
  const [nationality, setNationality] = useState('');
  const [showNationalityPicker, setShowNationalityPicker] = useState(false);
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
  const CaretIcon = showNationalityPicker ? CaretUp : CaretDown;
  const disabled = !email || !password || password !== repeatPassword || loading;

  return (
    <Screen keyboard>
      <View className="flex-row items-center px-5 pt-3">
        <BackButton />
        <StepBar step={1} total={4} />
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 28, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Txt variant="h1" className="mb-2">
          Créez votre compte
        </Txt>
        <Txt variant="body" tone="muted" className="mb-6">
          Ces informations personnalisent votre expérience et sécurisent vos documents de voyage.
        </Txt>

        {/* ── Identité ─────────────────────────────────── */}
        <Txt variant="section" tone="muted" className="mb-3">
          Identité
        </Txt>

        <Input
          label="Prénom *"
          placeholder="Marie"
          value={firstName}
          onChangeText={setFirstName}
          autoCapitalize="words"
        />
        <Input
          label="Nom *"
          placeholder="Chen"
          value={lastName}
          onChangeText={setLastName}
          autoCapitalize="words"
        />
        <Input
          label="Date de naissance (optionnel)"
          placeholder="JJ/MM/AAAA"
          value={dateOfBirth}
          onChangeText={handleDateInput}
          keyboardType="number-pad"
          maxLength={10}
        />

        {/* Nationalité */}
        <View className="mb-4">
          <Txt variant="label" tone="muted" className="mb-2 ml-1">
            Nationalité (optionnel)
          </Txt>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Nationalité"
            accessibilityState={{ expanded: showNationalityPicker }}
            className="h-[54px] rounded-[16px] flex-row items-center justify-between px-4 border border-v-border bg-v-surface active:opacity-80"
            onPress={() => setShowNationalityPicker(!showNationalityPicker)}
          >
            <Txt variant="body" tone={selectedNat ? 'text' : 'faint'}>
              {selectedNat ? selectedNat.label : 'Sélectionnez votre nationalité'}
            </Txt>
            <CaretIcon size={18} color={c.textMuted} />
          </Pressable>
          {showNationalityPicker && (
            <View className="bg-v-surface border border-v-border rounded-[16px] mt-2 overflow-hidden">
              {NATIONALITIES.map((nat, i) => {
                const selected = nationality === nat.code;
                return (
                  <Pressable
                    key={nat.code}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    className={`min-h-[44px] px-4 flex-row items-center justify-between active:opacity-70 ${
                      i > 0 ? 'border-t border-v-border' : ''
                    } ${selected ? 'bg-v-accent-tint' : ''}`}
                    onPress={() => {
                      setNationality(nat.code);
                      setShowNationalityPicker(false);
                    }}
                  >
                    <Txt variant="body" tone={selected ? 'accent' : 'text'}>
                      {nat.label}
                    </Txt>
                    {selected ? <Check size={18} color={accentText} weight="bold" /> : null}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        {/* ── Contact ──────────────────────────────────── */}
        <Txt variant="section" tone="muted" className="mb-3 mt-3">
          Contact
        </Txt>

        <Input
          label="Email *"
          placeholder="marie.chen@exemple.com"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <Input
          label="Téléphone (optionnel)"
          placeholder="+33 6 12 34 56 78"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={(t) => setPhone(formatPhoneInput(t))}
        />

        {/* ── Sécurité ─────────────────────────────────── */}
        <Txt variant="section" tone="muted" className="mb-3 mt-3">
          Sécurité
        </Txt>

        <Input
          label="Mot de passe *"
          placeholder="12 caractères minimum"
          password
          contextMenuHidden={true}
          value={password}
          onChangeText={setPassword}
        />
        <Txt variant="meta" tone="muted" className="-mt-2 mb-4 ml-1">
          12 caractères min · une majuscule · un chiffre · un caractère spécial
        </Txt>
        <Input
          label="Répéter le mot de passe *"
          placeholder="••••••••"
          secureTextEntry
          contextMenuHidden={true}
          value={repeatPassword}
          onChangeText={setRepeatPassword}
        />

        <Txt variant="meta" tone="muted" className="mt-1">
          * Champs obligatoires. Les champs optionnels améliorent la sécurité de vos documents de voyage.
        </Txt>
      </ScrollView>

      <View className="px-5 pb-4 pt-2">
        <Button label="Continuer" loading={loading} disabled={disabled} onPress={handleNext} />
      </View>
    </Screen>
  );
}
