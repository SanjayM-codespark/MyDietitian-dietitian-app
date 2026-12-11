import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage } from '../api/client';
import { getPage } from '../api/dietitian';
import RichText from '../components/RichText';
import ScreenHeader from '../components/ScreenHeader';
import { formatShortDate } from '../data/practice';
import { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';

// Privacy Policy / Terms / Refund Policy from GET /pages/{slug} (Markdown).
export default function PageScreen({ navigation, route }: ScreenProps<'Page'>) {
  const insets = useSafeAreaInsets();
  const { slug, title } = route.params;
  const [body, setBody] = useState<string | null>(null);
  const [updated, setUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getPage(slug)
      .then(({ page }) => {
        setBody(page.body);
        setUpdated(page.updated_at ? new Date(page.updated_at) : null);
      })
      .catch(e => setError(errorMessage(e)));
  }, [slug]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title={title} onBack={() => navigation.goBack()} />
      {body == null ? (
        <View style={styles.center}>
          {error ? <Text style={styles.error}>{error}</Text> : <ActivityIndicator color={colors.primary} />}
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
          {updated && <Text style={styles.updated}>Last updated {formatShortDate(updated)}</Text>}
          <RichText source={body} hideTitle={title} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  error: { fontFamily: fonts.medium, fontSize: 14, color: colors.textSoft, textAlign: 'center' },
  content: { paddingHorizontal: 17, paddingTop: 8 },
  updated: { marginBottom: 12, fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted },
});
