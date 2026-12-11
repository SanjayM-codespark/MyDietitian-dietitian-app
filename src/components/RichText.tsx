import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';

/*
 * Renders CMS / article bodies from the API. The server sends Markdown
 * ("# Title", "## 1. Services", "- item", "**bold**"); older content may be
 * simple HTML, which is turned into the same blocks.
 */

type Block =
  | { kind: 'h1' | 'h2' | 'p'; text: string }
  | { kind: 'li'; text: string; marker: string };

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;/g, '’');

/** simple HTML → Markdown, so both go through one parser */
const htmlToMarkdown = (html: string) =>
  decode(
    html
      .replace(/<h1[^>]*>/gi, '\n# ')
      .replace(/<h[2-6][^>]*>/gi, '\n## ')
      .replace(/<li[^>]*>/gi, '\n- ')
      .replace(/<(strong|b)>/gi, '**')
      .replace(/<\/(strong|b)>/gi, '**')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|h[1-6]|li|ul|ol)>/gi, '\n\n')
      .replace(/<[^>]+>/g, ''),
  );

function parse(source: string): Block[] {
  const md = /<[a-z][\s\S]*>/i.test(source) ? htmlToMarkdown(source) : decode(source);
  const blocks: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) {
      blocks.push({ kind: 'p', text: para.join(' ') });
      para = [];
    }
  };
  md.split('\n').forEach(raw => {
    const line = raw.trim();
    let m: RegExpExecArray | null;
    if (!line) {
      flush();
    } else if ((m = /^#\s+(.*)$/.exec(line))) {
      flush();
      blocks.push({ kind: 'h1', text: m[1] });
    } else if ((m = /^#{2,6}\s+(.*)$/.exec(line))) {
      flush();
      blocks.push({ kind: 'h2', text: m[1] });
    } else if ((m = /^[-*•]\s+(.*)$/.exec(line))) {
      flush();
      blocks.push({ kind: 'li', text: m[1], marker: '•' });
    } else {
      para.push(line);
    }
  });
  flush();
  return blocks;
}

/** "**bold** text" → nested <Text> runs */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') && p.endsWith('**') ? (
          <Text key={i} style={styles.bold}>
            {p.slice(2, -2)}
          </Text>
        ) : (
          p
        ),
      )}
    </>
  );
}

type Props = {
  source: string;
  /** skip a leading "# Title" that repeats the screen title */
  hideTitle?: string;
};

export default function RichText({ source, hideTitle }: Props) {
  let blocks = parse(source);
  if (hideTitle && blocks[0]?.kind === 'h1' && blocks[0].text.trim().toLowerCase() === hideTitle.trim().toLowerCase()) {
    blocks = blocks.slice(1);
  }
  return (
    <View>
      {blocks.map((b, i) =>
        b.kind === 'li' ? (
          <View key={i} style={styles.li}>
            <Text style={styles.body}>{b.marker}</Text>
            <Text style={[styles.body, styles.flex]}>
              <Inline text={b.text} />
            </Text>
          </View>
        ) : (
          <Text key={i} style={[b.kind === 'h1' ? styles.h1 : b.kind === 'h2' ? styles.h2 : styles.body, i === 0 && styles.first]}>
            <Inline text={b.text} />
          </Text>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  first: { marginTop: 0 },
  h1: { marginTop: 18, fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, color: colors.primary },
  h2: { marginTop: 18, fontFamily: fonts.bold, fontSize: 15.5, lineHeight: 22, color: colors.primary },
  body: { marginTop: 8, fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: colors.textBody },
  bold: { fontFamily: fonts.bold },
  li: { flexDirection: 'row', gap: 8, paddingLeft: 4 },
});
