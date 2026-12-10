import React from 'react';
import { Image, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Card from '../components/Card';
import Icon, { IconName } from '../components/Icon';
import ScreenHeader from '../components/ScreenHeader';
import { TAB_BAR_SPACE } from '../components/TabBar';
import { useRegistration } from '../context/RegistrationContext';
import { ME } from '../data/practice';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors, fonts } from '../theme';
import { appAlert } from '../components/AppAlert';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Profile'>,
  NativeStackScreenProps<RootStackParamList>
>;

export default function ProfileScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { registration } = useRegistration();
  const name = registration.fullName.trim() || ME.name;

  const logOut = () =>
    appAlert('Log out?', 'You’ll need to sign in again to manage your practice.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        // TODO: clear the session with the API
        onPress: () =>
          navigation
            .getParent<NativeStackNavigationProp<RootStackParamList>>()
            ?.reset({ index: 0, routes: [{ name: 'Onboarding' }] }),
      },
    ], { icon: 'logout' });

  const items: { icon: IconName; label: string; onPress: () => void; danger?: boolean }[] = [
    { icon: 'user', label: 'Professional Profile', onPress: () => navigation.navigate('ProfessionalProfile', { mode: 'edit' }) },
    { icon: 'calendarTab', label: 'Availability & Schedule', onPress: () => navigation.navigate('Availability') },
    // TODO: help & support screen
    { icon: 'help', label: 'Help & Support', onPress: () => appAlert('Help & Support', 'Email us at support@mydietitian.my', undefined, { icon: 'help' }) },
    { icon: 'logout', label: 'Log-Out', onPress: logOut, danger: true },
  ];

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Profile" onBack={() => navigation.navigate('Home')} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + TAB_BAR_SPACE }]}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.me}>
          <Image source={ME.avatar} style={styles.avatar} />
          <View style={styles.flex}>
            <Text style={styles.name} numberOfLines={1}>
              {name}
            </Text>
            <Text style={styles.role}>{ME.role}</Text>
          </View>
        </Card>

        <Card style={styles.menu}>
          {items.map((it, i) => (
            <Pressable
              key={it.label}
              onPress={it.onPress}
              style={({ pressed }) => [styles.item, i < items.length - 1 && styles.divider, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Icon name={it.icon} size={24} strokeWidth={1.8} color={it.danger ? colors.danger : colors.text} />
              <Text style={[styles.itemText, it.danger && styles.danger]}>{it.label}</Text>
              <Icon name="chevronRight" size={20} strokeWidth={2.2} color={colors.text} />
            </Pressable>
          ))}
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { paddingHorizontal: 17, paddingTop: 12, gap: 14 },
  me: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#E6E7E5' },
  name: { fontFamily: fonts.bold, fontSize: 22, color: colors.primary },
  role: { marginTop: 2, fontFamily: fonts.medium, fontSize: 13, color: colors.textSoft },
  menu: { paddingVertical: 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  pressed: { opacity: 0.6 },
  itemText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 15.5, color: colors.text },
  danger: { color: colors.danger },
});
