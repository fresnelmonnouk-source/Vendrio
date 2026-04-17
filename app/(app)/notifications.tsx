import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const MOCK_NOTIFICATIONS = [
  {
    id: '1',
    title: 'Bienvenue sur Vendrio !',
    message: 'Votre compte est prêt. Commencez à explorer le monde avec CoPilot.',
    time: 'Il y a 2h',
    isRead: false,
    icon: 'sparkles',
    color: '#FF6B35',
  },
  {
    id: '2',
    title: 'Programme prêt 🇯🇵',
    message: 'Votre itinéraire pour le Japon a été généré avec succès par notre IA.',
    time: 'Il y a 5h',
    isRead: true,
    icon: 'airplane',
    color: '#7C3AED',
  },
  {
    id: '3',
    title: 'Passeport validé',
    message: 'Votre document a été vérifié. Tout est en ordre pour votre prochain départ.',
    time: 'Hier',
    isRead: true,
    icon: 'checkmark-circle',
    color: '#10B981',
  },
];

export default function NotificationsScreen() {
  const router = useRouter();
  const [notifications, setNotifications] = useState(MOCK_NOTIFICATIONS);

  const markAllAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, isRead: true })));
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F7F7F5]">
      {/* Header */}
      <View className="px-6 py-4 flex-row items-center border-b border-gray-100 bg-white">
        <TouchableOpacity onPress={() => router.back()} className="p-2 -ml-2">
          <Ionicons name="arrow-back" size={24} color="#1B4F72" />
        </TouchableOpacity>
        <Text className="flex-1 text-xl font-bold ml-2">
          Notifications
        </Text>
        <TouchableOpacity onPress={markAllAsRead}>
          <Text className="text-primary font-medium text-sm">Tout lire</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        {notifications.length > 0 ? (
          notifications.map((notif) => (
            <TouchableOpacity 
              key={notif.id}
              className={`px-6 py-5 border-b border-gray-50 flex-row items-start ${!notif.isRead ? 'bg-orange-50/30' : ''}`}
            >
              <View 
                className="w-12 h-12 rounded-full items-center justify-center mr-4"
                style={{ backgroundColor: `${notif.color}15` }}
              >
                <Ionicons name={notif.icon as any} size={24} color={notif.color} />
              </View>
              
              <View className="flex-1">
                <View className="flex-row justify-between items-start mb-1">
                  <Text className={`text-gray-900 text-base ${!notif.isRead ? 'font-bold' : 'font-semibold'}`}>
                    {notif.title}
                  </Text>
                  {!notif.isRead && (
                    <View className="w-2 h-2 rounded-full bg-primary mt-2" />
                  )}
                </View>
                <Text className="text-gray-500 text-sm leading-5 mb-2">
                  {notif.message}
                </Text>
                <Text className="text-gray-400 text-xs">
                  {notif.time}
                </Text>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View className="flex-1 items-center justify-center py-20 px-10">
            <View className="w-24 h-24 bg-gray-50 rounded-full items-center justify-center mb-6">
              <Ionicons name="notifications-off-outline" size={48} color="#D1D5DB" />
            </View>
            <Text className="text-xl font-bold text-gray-800 mb-2">Aucune notification</Text>
            <Text className="text-gray-500 text-center">
              Nous vous préviendrons dès qu'il se passera quelque chose d'intéressant !
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
