import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { errorCodes, isErrorWithCode, pick, types } from '@react-native-documents/picker';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Card from '../components/Card';
import Icon, { IconName } from '../components/Icon';
import ScreenHeader from '../components/ScreenHeader';
import { TAB_BAR_SPACE } from '../components/TabBar';
import { errorMessage, isApiError } from '../api/client';
import { uploadAvatar } from '../api/dietitian';
import { imageFrom } from '../api/mappers';
import { useSession } from '../context/SessionContext';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors, fonts } from '../theme';
import { appAlert } from '../components/AppAlert';

const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Profile'>,
  NativeStackScreenProps<RootStackParamList>
>;

export default function ProfileScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { user, signOut, setUser } = useSession();
  const [uploading, setUploading] = useState(false);

  // pick an image and POST /me/avatar
  const changePhoto = async () => {
    try {
      const [file] = await pick({ type: [types.images] });
      if ((file.size ?? 0) > MAX_PHOTO_BYTES) {
        appAlert('Photo too large', 'Please choose a photo under 4 MB.', undefined, { tone: 'warning' });
        return;
      }
      setUploading(true);
      const res = await uploadAvatar({ uri: file.uri, name: file.name ?? 'avatar.jpg', type: file.type ?? 'image/jpeg' });
      setUser(res.user);
    } catch (e) {
      if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) {
        return;
      }
      appAlert(
        'Could not update your photo',
        isApiError(e) ? e.field('avatar') ?? e.message : errorMessage(e),
        undefined,
        { tone: 'warning' },
      );
    } finally {
      setUploading(false);
    }
  };
  const name = user?.profile.full_name || user?.name || '';

  const logOut = () =>
    appAlert('Log out?', 'You’ll need to sign in again to manage your practice.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          navigation
            .getParent<NativeStackNavigationProp<RootStackParamList>>()
            ?.reset({ index: 0, routes: [{ name: 'Onboarding' }] });
        },
      },
    ], { icon: 'logout' });

  const items: { icon: IconName; label: string; onPress: () => void; danger?: boolean }[] = [
    { icon: 'user', label: 'Professional Profile', onPress: () => navigation.navigate('ProfessionalProfile', { mode: 'edit' }) },
    { icon: 'calendarTab', label: 'Availability & Schedule', onPress: () => navigation.navigate('Availability') },
    { icon: 'wallet', label: 'Bank Details', onPress: () => navigation.navigate('BankDetails') },
    { icon: 'help', label: 'Help & Support', onPress: () => navigation.navigate('Support') },
    {
      icon: 'privacy',
      label: 'Privacy Policy',
      onPress: () => navigation.navigate('Page', { slug: 'privacy-policy', title: 'Privacy Policy' }),
    },
    {
      icon: 'document',
      label: 'Terms & Conditions',
      onPress: () => navigation.navigate('Page', { slug: 'terms-and-conditions', title: 'Terms & Conditions' }),
    },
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
          <Pressable
            onPress={changePhoto}
            disabled={uploading}
            accessibilityRole="button"
            accessibilityLabel="Change profile photo"
          >
            <Image source={imageFrom(user?.avatar_url)} style={styles.avatar} />
            {uploading ? (
              <View style={styles.avatarBusy}>
                <ActivityIndicator color={colors.white} />
              </View>
            ) : (
              <View style={styles.editBadge}>
                <Icon name="pencil" size={11} strokeWidth={2.4} color={colors.white} />
              </View>
            )}
          </Pressable>
          <View style={styles.flex}>
            <Text style={styles.name} numberOfLines={1}>
              {name}
            </Text>
            <Text style={styles.role}>{user?.profile.title ?? ''}</Text>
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
  avatarBusy: {
    ...StyleSheet.absoluteFill,
    borderRadius: 27,
    backgroundColor: 'rgba(0,44,23,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.white,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontFamily: fonts.bold, fontSize: 22, color: colors.primary },
  role: { marginTop: 2, fontFamily: fonts.medium, fontSize: 13, color: colors.textSoft },
  menu: { paddingVertical: 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  pressed: { opacity: 0.6 },
  itemText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 15.5, color: colors.text },
  danger: { color: colors.danger },
});
