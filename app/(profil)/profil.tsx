import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Modal, TextInput, ActivityIndicator, Linking, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuthStore } from '../../stores/authStore';
import { useCopilotStore } from '../../stores/copilotStore';
import { useVoyageStore } from '../../stores/voyageStore';
import { authService } from '../../services/authService';
import * as ImagePicker from 'expo-image-picker';

// ─── Stat Card ────────────────────────────────────────────────

const StatCard = ({
  icon,
  value,
  label,
  color,
}: {
  icon: string;
  value: string | number;
  label: string;
  color: string;
}) => (
  <View className="flex-1 items-center bg-white rounded-2xl py-4 px-2 border border-gray-100 shadow-sm mx-1">
    <Ionicons name={icon as any} size={22} color={color} />
    <Text className="font-bold text-gray-800 text-xl mt-1">{value || 0}</Text>
    <Text className="text-gray-500 text-xs font-medium mt-0.5 text-center">{label}</Text>
  </View>
);

// ─── Menu Item ────────────────────────────────────────────────

const MenuItem = ({
  icon,
  label,
  sublabel,
  onPress,
  color = '#374151',
}: {
  icon: string;
  label: string;
  sublabel?: string;
  onPress: () => void;
  color?: string;
}) => (
  <TouchableOpacity
    onPress={onPress}
    className="flex-row items-center py-4 border-b border-gray-50"
    activeOpacity={0.7}
  >
    <View
      className="w-9 h-9 rounded-full items-center justify-center mr-3"
      style={{ backgroundColor: color + '18' }}
    >
      <Ionicons name={icon as any} size={18} color={color} />
    </View>
    <View className="flex-1">
      <Text className="font-semibold text-gray-800">{label}</Text>
      {sublabel && <Text className="text-gray-400 text-xs mt-0.5">{sublabel}</Text>}
    </View>
    <Ionicons name="chevron-forward" size={18} color="#D1D5DB" />
  </TouchableOpacity>
);

// ─── Edit Modal Component ─────────────────────────────────────

const EditModal = ({
  visible,
  title,
  label,
  value,
  onSave,
  onClose,
  loading = false,
  errorMsg = null,
}: {
  visible: boolean;
  title: string;
  label: string;
  value: string;
  onSave: (val: string) => void;
  onClose: () => void;
  loading?: boolean;
  errorMsg?: string | null;
}) => {
  const [text, setText] = useState(value);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 justify-center px-6">
        <View className="bg-white rounded-3xl p-6 shadow-2xl">
          <Text className="font-bold text-gray-800 text-xl mb-2">{title}</Text>
          <Text className="text-gray-500 mb-4">{label}</Text>
          <TextInput
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-lg text-gray-800 mb-2"
            value={text}
            onChangeText={setText}
            autoFocus
          />
          {errorMsg && (
            <Text className="text-red-500 text-xs font-medium mb-4 px-1">{errorMsg}</Text>
          )}
          <View className="flex-row justify-end mt-2">
            <TouchableOpacity onPress={onClose} className="px-4 py-2 mr-2">
              <Text className="text-gray-400 font-bold uppercase text-xs tracking-widest">Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onSave(text)}
              disabled={loading || !text.trim()}
              className="bg-primary rounded-xl px-6 py-2 shadow-sm"
              style={{ opacity: loading || !text.trim() ? 0.6 : 1 }}
            >
              {loading ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text className="text-white font-bold uppercase text-xs tracking-widest">Enregistrer</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// ─── Screen ───────────────────────────────────────────────────

export default function ProfilScreen() {
  const router = useRouter();
  const { user, profile } = useAuthStore();
  const { botName, setBotName } = useCopilotStore();
  const { voyages, fetchVoyages } = useVoyageStore();

  useEffect(() => { fetchVoyages(); }, []);

  const statVoyages = voyages.filter(v => v.status === 'completed' || v.status === 'active').length;
  const statPays = new Set(voyages.flatMap(v => v.countries ?? [])).size;
  const statJours = voyages
    .filter(v => v.status === 'completed')
    .reduce((sum, v) => sum + Math.ceil((new Date(v.endDate).getTime() - new Date(v.startDate).getTime()) / 86400000), 0);
  const npsValues = voyages.map(v => v.nps).filter((n): n is number => n != null);
  const statNps = npsValues.length > 0 ? (npsValues.reduce((a, b) => a + b, 0) / npsValues.length).toFixed(1) : '—';

  const GENDER_LABELS = { M: 'Masculin', F: 'Féminin', X: 'Autre' };

  const [modalType, setModalType] = useState<'profile' | 'bot' | 'help' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const openModal = (type: 'profile' | 'bot' | 'help') => {
    setErrorMsg(null);
    setModalType(type);
  };

  const handleUpdateProfile = async (newName: string) => {
    const sanitized = newName.trim();
    if (sanitized.length < 2 || sanitized.length > 50) {
      setErrorMsg("Le prénom doit faire entre 2 et 50 caractères.");
      return;
    }
    
    setErrorMsg(null);
    setLoading(true);
    try {
      const { success } = await authService.updateProfile({ firstName: sanitized });
      setLoading(false);
      if (success) {
        setModalType(null);
      } else {
        setErrorMsg("Impossible de mettre à jour le profil. Réessayez plus tard.");
      }
    } catch (e) {
      setLoading(false);
      setErrorMsg("Une erreur réseau est survenue.");
    }
  };

  const handleUpdateBotName = (newName: string) => {
    const sanitized = newName.trim();
    if (sanitized && sanitized.length <= 30) {
      setBotName(sanitized);
      setModalType(null);
    }
  };

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      alert("Nous avons besoin de votre permission pour accéder à vos photos.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0].uri) {
      setUploading(true);
      try {
        const { success, publicUrl, error } = await authService.uploadAvatar(user!.id, result.assets[0].uri);
        if (success && publicUrl) {
          await authService.updateProfile({ avatarUrl: publicUrl });
        } else {
          alert(error || "Erreur lors de l'upload de l'image.");
        }
      } catch (e) {
        alert("Une erreur est survenue lors de l'upload.");
      } finally {
        setUploading(false);
      }
    }
  };

  const firstName = profile?.firstName || user?.email?.split('@')[0] || 'Voyageur';
  const lastName = profile?.lastName || '';
  const email = user?.email || '';
  const avatarUrl = profile?.avatarUrl ?? null;

  return (
    <SafeAreaView className="flex-1 bg-[#F7F7F5]">
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <LinearGradient
          colors={['#FF6B35', '#FF8C5A']}
          className="pt-6 pb-10 px-6 items-center"
        >
          <View className="relative mb-4">
            <View
              style={{
                width: 96, height: 96, borderRadius: 9999,
                shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
                shadowRadius: 10, shadowOpacity: 0.2,
                ...(Platform.OS === 'android' ? { elevation: 8 } : {}),
              }}
            >
              <View
                style={{
                  width: 96, height: 96, borderRadius: 9999,
                  borderWidth: 4, borderColor: '#ffffff',
                  overflow: 'hidden',
                }}
              >
                {avatarUrl ? (
                  <Image source={{ uri: avatarUrl }} style={{ width: '100%', height: '100%' }} />
                ) : (
                  <View style={{ width: '100%', height: '100%', backgroundColor: '#FFE8DC', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#FF6B35', fontWeight: 'bold', fontSize: 32 }}>
                      {firstName?.charAt(0)?.toUpperCase() ?? '?'}
                    </Text>
                  </View>
                )}
                {uploading && (
                  <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center' }}>
                    <ActivityIndicator color="#FF6B35" />
                  </View>
                )}
              </View>
            </View>
            <TouchableOpacity 
              onPress={handlePickImage}
              className="absolute bottom-0 right-0 bg-white w-8 h-8 rounded-full items-center justify-center shadow-md"
            >
              <Ionicons name="camera" size={14} color="#FF6B35" />
            </TouchableOpacity>
          </View>
          <Text className="text-white font-bold text-2xl">{firstName} {lastName}</Text>
          <Text className="text-white/80 font-medium mt-1">{email}</Text>
          <TouchableOpacity 
            onPress={() => openModal('bot')}
            className="flex-row items-center bg-white/20 rounded-full px-4 py-2 mt-3 active:opacity-70"
          >
            <Ionicons name="sparkles" size={14} color="white" />
            <Text className="text-white font-bold text-sm ml-1.5">CoPilot : {botName}</Text>
          </TouchableOpacity>
        </LinearGradient>

        <View className="flex-row px-4 -mt-5 mb-6">
          <StatCard icon="airplane" value={statVoyages} label="Voyages" color="#FF6B35" />
          <StatCard icon="globe" value={statPays} label="Pays" color="#7C3AED" />
          <StatCard icon="calendar" value={statJours} label="Jours" color="#3B82F6" />
          <StatCard icon="star" value={statNps} label="NPS moy." color="#F59E0B" />
        </View>

        {/* Sections */}

        <View className="px-4 mb-6">
          <Text className="font-bold text-gray-500 text-xs uppercase tracking-widest mb-2 px-1">Détails du Voyageur</Text>
          <View className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4">
            <View className="flex-row items-center py-4 border-b border-gray-50">
              <View className="w-9 h-9 rounded-full bg-sand/10 items-center justify-center mr-3">
                <Ionicons name="person-outline" size={18} color="#FF6B35" />
              </View>
              <View className="flex-1">
                <Text className="text-gray-400 text-xs mb-0.5">Genre</Text>
                <Text className="font-semibold text-gray-800">
                  {profile?.gender ? GENDER_LABELS[profile.gender as keyof typeof GENDER_LABELS] : '-'}
                </Text>
              </View>
            </View>
            <View className="flex-row items-center py-4 border-b border-gray-50">
              <View className="w-9 h-9 rounded-full bg-sand/10 items-center justify-center mr-3">
                <Ionicons name="calendar-outline" size={18} color="#FF6B35" />
              </View>
              <View className="flex-1">
                <Text className="text-gray-400 text-xs mb-0.5">Date de naissance</Text>
                <Text className="font-semibold text-gray-800">
                  {profile?.dateOfBirth ? new Date(profile.dateOfBirth).toLocaleDateString('fr-FR') : '-'}
                </Text>
              </View>
            </View>
            <View className="flex-row items-center py-4">
              <View className="w-9 h-9 rounded-full bg-sand/10 items-center justify-center mr-3">
                <Ionicons name="flag-outline" size={18} color="#FF6B35" />
              </View>
              <View className="flex-1">
                <Text className="text-gray-400 text-xs mb-0.5">Nationalité</Text>
                <Text className="font-semibold text-gray-800">{profile?.nationality || '-'}</Text>
              </View>
            </View>
          </View>
        </View>

        <View className="px-4 mb-6">
          <Text className="font-bold text-gray-500 text-xs uppercase tracking-widest mb-2 px-1">Mon Compte</Text>
          <View className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4">
            <MenuItem 
              icon="person-outline" 
              label="Modifier mon profil" 
              sublabel="Changer votre prénom"
              onPress={() => openModal('profile')} 
              color="#FF6B35" 
            />
            <MenuItem 
              icon="lock-closed-outline" 
              label="Sécurité" 
              sublabel="Mot de passe"
              onPress={() => router.push('/(auth)/forgot-password')} 
              color="#374151" 
            />
          </View>
        </View>

        <View className="px-4 mb-6">
          <Text className="font-bold text-gray-500 text-xs uppercase tracking-widest mb-2 px-1">Mes Voyages</Text>
          <View className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4">
            <MenuItem
              icon="time-outline"
              label="Historique de voyages"
              onPress={() => router.push('/(profil)/historique')}
              color="#3B82F6"
            />
            <MenuItem
              icon="heart-outline"
              label="Mes favoris"
              onPress={() => router.push('/(profil)/favoris')}
              color="#EF4444"
            />
            <MenuItem
              icon="receipt-outline"
              label="Mes réservations"
              sublabel="Vols & hôtels · billets"
              onPress={() => router.push('/mes-reservations' as any)}
              color="#10B981"
            />
          </View>
        </View>

        <View className="px-4 mb-10">
          <Text className="font-bold text-gray-500 text-xs uppercase tracking-widest mb-2 px-1">Application</Text>
          <View className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4">
            <MenuItem 
              icon="settings-outline" 
              label="Réglages" 
              onPress={() => router.push('/(profil)/parametres')} 
              color="#6B7280" 
            />
            <MenuItem 
              icon="help-circle-outline" 
              label="Aide & Feedback" 
              onPress={() => openModal('help')} 
              color="#62BB46" 
            />
          </View>
        </View>

        {/* Déconnexion */}
        <View className="px-4 mb-12">
          <TouchableOpacity
            className="bg-red-50 border border-red-200 rounded-2xl py-4 items-center flex-row justify-center active:opacity-80"
            onPress={async () => {
              await authService.signOut();
              router.replace('/login');
            }}
          >
            <Ionicons name="log-out-outline" size={20} color="#EF4444" />
            <Text className="text-red-500 font-bold text-base ml-2">Se déconnecter</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Modals */}
      <EditModal
        visible={modalType === 'profile'}
        title="Modifier mon profil"
        label="Indiquez votre prénom :"
        value={firstName}
        onSave={handleUpdateProfile}
        onClose={() => setModalType(null)}
        loading={loading}
        errorMsg={modalType === 'profile' ? errorMsg : null}
      />
      <EditModal
        visible={modalType === 'bot'}
        title="Nom du CoPilot"
        label="Comment souhaitez-vous appeler votre assistant ?"
        value={botName}
        onSave={handleUpdateBotName}
        onClose={() => setModalType(null)}
        loading={loading}
        errorMsg={modalType === 'bot' ? errorMsg : null}
      />

      {/* Aide & Feedback */}
      <Modal 
        visible={modalType === 'help'} 
        transparent 
        animationType="slide" 
        onRequestClose={() => setModalType(null)}
      >
        <TouchableOpacity 
          activeOpacity={1} 
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}
          onPress={() => setModalType(null)}
        >
          <TouchableOpacity 
            activeOpacity={1} 
            style={{ backgroundColor: 'white', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 28, paddingBottom: 48 }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
              <Text style={{ flex: 1, fontWeight: 'bold', fontSize: 22, color: '#111827' }}>Aide & Feedback</Text>
              <TouchableOpacity onPress={() => setModalType(null)}>
                <Ionicons name="close" size={26} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            {[
              { icon: 'mail-outline', label: 'Nous écrire par email', sublabel: 'support@travelflow.app', action: () => Linking.openURL('mailto:support@travelflow.app') },
              { icon: 'logo-whatsapp', label: 'Chat WhatsApp', sublabel: 'Réponse rapide · 9h-18h', action: () => Linking.openURL('https://wa.me/33600000000') },
              { icon: 'document-text-outline', label: 'FAQ et tutoriels', sublabel: 'Accéder à la documentation', action: () => Linking.openURL('https://travelflow.app/aide') },
              { icon: 'star-outline', label: 'Laisser un avis', sublabel: 'Sur l\'App Store / Play Store', action: () => Linking.openURL('https://travelflow.app') },
            ].map((item, idx) => (
              <TouchableOpacity
                key={idx}
                style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#F9FAFB' }}
                onPress={item.action}
                activeOpacity={0.7}
              >
                <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF7ED', alignItems: 'center', justifyContent: 'center', marginRight: 14 }}>
                  <Ionicons name={item.icon as any} size={22} color="#FF6B35" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '600', color: '#111827', fontSize: 15 }}>{item.label}</Text>
                  <Text style={{ color: '#9CA3AF', fontSize: 12, marginTop: 2 }}>{item.sublabel}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#D1D5DB" />
              </TouchableOpacity>
            ))}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}
