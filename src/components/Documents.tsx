import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { errorCodes, isErrorWithCode, pick, types } from '@react-native-documents/picker';
import Svg, { Path, Text as SvgText } from 'react-native-svg';
import { SharedFile } from '../data/practice';
import { colors, fonts } from '../theme';
import { appAlert } from './AppAlert';
import Icon from './Icon';

const MAX_MB = 10;

export const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export function FileIcon({ type }: { type: string | null }) {
  const pdf = !type || type.includes('pdf');
  return (
    <Svg width={28} height={34} viewBox="0 0 32 38">
      <Path d="M4 0h17l11 11v23a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4z" fill={pdf ? '#E5252A' : '#3B6FD8'} />
      <Path d="M21 0l11 11h-7a4 4 0 0 1-4-4z" fill={pdf ? '#F58C8F' : '#9DB8F0'} />
      <SvgText x={15} y={28} fontSize={8.5} fontWeight="bold" fill="#FFFFFF" textAnchor="middle">
        {pdf ? 'PDF' : 'IMG'}
      </SvgText>
    </Svg>
  );
}

/** Opens a file: server files carry a signed download link (valid ~1 hour), local ones open from the device. */
export const openFile = (file: { uri: string; name: string }) =>
  Linking.openURL(file.uri).catch(() =>
    appAlert('Could not open the file', `${file.name} can’t be opened on this device.`, undefined, { tone: 'warning' }),
  );

/** An attached file — tap to open, × to remove. */
export function FileRow({ file, onRemove }: { file: SharedFile; onRemove: () => void }) {
  return (
    <Pressable
      style={styles.file}
      onPress={() => file.uri && openFile(file)}
      accessibilityRole="button"
      accessibilityLabel={`Open ${file.name}`}
    >
      <FileIcon type={file.type} />
      <View style={styles.flex}>
        <Text style={styles.fileName} numberOfLines={1}>
          {file.name}
        </Text>
        <Text style={styles.fileSize}>{formatSize(file.size)}</Text>
      </View>
      <Pressable onPress={onRemove} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remove ${file.name}`}>
        <Icon name="close" size={20} strokeWidth={2.2} color={colors.text} />
      </Pressable>
    </Pressable>
  );
}

/**
 * Opens the system file picker for PDFs and images (max 10 MB each).
 * Resolves with the accepted files; [] when cancelled.
 */
export function useDocumentPicker() {
  const [picking, setPicking] = useState(false);

  const pickDocuments = async (multiple = true): Promise<SharedFile[]> => {
    try {
      setPicking(true);
      const picked = await pick({ type: [types.pdf, types.images], allowMultiSelection: multiple });
      const limit = MAX_MB * 1024 * 1024;
      if (picked.some(f => (f.size ?? 0) > limit)) {
        appAlert('Some files were skipped', `Files must be under ${MAX_MB} MB.`, undefined, { tone: 'warning' });
      }
      return picked
        .filter(f => (f.size ?? 0) <= limit)
        .map(f => ({ uri: f.uri, name: f.name ?? 'Document', size: f.size ?? 0, type: f.type ?? null }));
    } catch (e) {
      if (!(isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED)) {
        appAlert('Could not open the file', 'Please try again with a PDF, JPG or PNG file.', undefined, {
          tone: 'warning',
        });
      }
      return [];
    } finally {
      setPicking(false);
    }
  };

  return { picking, pickDocuments };
}

/** adds newly picked files, skipping ones already attached */
export const mergeFiles = (prev: SharedFile[], added: SharedFile[]) => [
  ...prev,
  ...added.filter(f => !prev.some(x => x.uri === f.uri)),
];

const styles = StyleSheet.create({
  flex: { flex: 1 },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  fileName: { fontFamily: fonts.semiBold, fontSize: 12.5, color: colors.text },
  fileSize: { marginTop: 3, fontFamily: fonts.regular, fontSize: 11.5, color: colors.textSoft },
});
