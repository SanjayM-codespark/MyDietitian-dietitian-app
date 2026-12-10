import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../theme';

export type IconName =
  | 'arrowLeft'
  | 'plus'
  | 'arrowRight'
  | 'phone'
  | 'mail'
  | 'user'
  | 'calendar'
  | 'gender'
  | 'male'
  | 'female'
  | 'xSquare'
  | 'height'
  | 'weight'
  | 'chevronDown'
  | 'chevronUp'
  | 'plusCircle'
  | 'heart'
  | 'heartFilled'
  | 'shield'
  | 'search'
  | 'chat'
  | 'home'
  | 'homeFilled'
  | 'calendarTab'
  | 'star'
  | 'briefcase'
  | 'weightLoss'
  | 'diabetesDrop'
  | 'kidneys'
  | 'dumbbell'
  | 'filter'
  | 'video'
  | 'info'
  | 'help'
  | 'privacy'
  | 'logout'
  | 'chevronRight'
  | 'close'
  | 'pencil'
  | 'check'
  | 'creditCard'
  | 'wallet'
  | 'copy'
  | 'location'
  | 'waist'
  | 'download'
  | 'mic'
  | 'micOff'
  | 'videoOff'
  | 'phoneDown'
  | 'cameraFlip'
  | 'bell'
  | 'document'
  | 'certificate'
  | 'upload'
  | 'coins'
  | 'clock'
  | 'trash'
  | 'stethoscope';

type Props = {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
};

// Line icons drawn to match the Figma's outline style (24×24 grid).
export default function Icon({
  name,
  size = 22,
  color = colors.textBody,
  strokeWidth = 1.7,
}: Props) {
  const p = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  const body = () => {
    switch (name) {
      case 'arrowLeft':
        return (
          <>
            <Path d="M20 12H4" {...p} />
            <Path d="M11 5l-7 7 7 7" {...p} />
          </>
        );
      case 'arrowRight':
        return (
          <>
            <Path d="M4 12h16" {...p} />
            <Path d="M13 5l7 7-7 7" {...p} />
          </>
        );
      case 'phone':
        return (
          <>
            <Rect x={6} y={2.5} width={12} height={19} rx={2.5} {...p} />
            <Path d="M11 18.5h2" {...p} />
          </>
        );
      case 'mail':
        return (
          <>
            <Rect x={2.5} y={5} width={19} height={14} rx={2.5} {...p} />
            <Path d="M3 6.5l9 6.5 9-6.5" {...p} />
          </>
        );
      case 'user':
        return (
          <>
            <Circle cx={12} cy={7.5} r={4} {...p} />
            <Path d="M4.5 21c0-4.1 3.4-7 7.5-7s7.5 2.9 7.5 7" {...p} />
          </>
        );
      case 'calendar':
        return (
          <>
            <Rect x={3} y={4.5} width={18} height={16.5} rx={3} {...p} />
            <Path d="M3 9.5h18M8 2.5v4M16 2.5v4" {...p} />
            <Path d="M8 14.5h.01M12 14.5h.01M16 14.5h.01" {...p} strokeWidth={2.4} />
          </>
        );
      case 'gender':
        return (
          <>
            <Circle cx={10} cy={11} r={5} {...p} />
            <Path d="M10 16v6M7 19.5h6M14 7l5.5-5.5M15.5 1.5h4v4" {...p} />
            <Path d="M14.5 6.2a5 5 0 1 1 0 9.6" {...p} />
          </>
        );
      case 'male':
        return (
          <>
            <Circle cx={10} cy={14} r={6} {...p} />
            <Path d="M14.5 9.5L21 3M15.5 3H21v5.5" {...p} />
          </>
        );
      case 'female':
        return (
          <>
            <Circle cx={12} cy={9} r={6} {...p} />
            <Path d="M12 15v7M9 19h6" {...p} />
          </>
        );
      case 'xSquare':
        return (
          <>
            <Rect x={3} y={3} width={18} height={18} rx={5} {...p} />
            <Path d="M9 9l6 6M15 9l-6 6" {...p} />
          </>
        );
      case 'height':
        return (
          <>
            <Rect x={3} y={2.5} width={8} height={19} rx={1.5} {...p} />
            <Path d="M3 7h3M3 11.5h4M3 16h3" {...p} />
            <Path d="M17.5 3v18M15 5.5L17.5 3 20 5.5M15 18.5l2.5 2.5 2.5-2.5" {...p} />
          </>
        );
      case 'weight':
        return (
          <>
            <Rect x={3} y={3} width={18} height={18} rx={4} {...p} />
            <Path d="M7.5 8.5c2.6-2 6.4-2 9 0" {...p} />
            <Path d="M12 7.2l1-1.6" {...p} />
          </>
        );
      case 'chevronDown':
        return <Path d="M6 9l6 6 6-6" {...p} />;
      case 'chevronUp':
        return <Path d="M18 15l-6-6-6 6" {...p} />;
      case 'plusCircle':
        return (
          <>
            <Circle cx={12} cy={12} r={9.5} {...p} />
            <Path d="M8 12h8M12 8v8" {...p} />
          </>
        );
      case 'heart':
        return (
          <Path
            d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"
            {...p}
          />
        );
      case 'heartFilled':
        return (
          <Path
            d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"
            fill={color}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        );
      case 'search':
        return (
          <>
            <Circle cx={11} cy={11} r={7.5} {...p} />
            <Path d="M20.5 20.5l-4.2-4.2" {...p} />
          </>
        );
      case 'chat':
        return (
          <>
            <Path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 15.5z" {...p} />
            <Path d="M8 8h8M8 11.5h5" {...p} />
          </>
        );
      case 'home':
        return (
          <Path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.5h-6v5.5H5.5A1.5 1.5 0 0 1 4 19z" {...p} />
        );
      case 'homeFilled':
        return (
          <Path
            d="M3.6 10.2L12 3.4l8.4 6.8c.4.3.6.8.6 1.3V19a2 2 0 0 1-2 2h-3.5v-5.5a1 1 0 0 0-1-1h-5a1 1 0 0 0-1 1V21H5a2 2 0 0 1-2-2v-7.5c0-.5.2-1 .6-1.3z"
            fill={color}
          />
        );
      case 'calendarTab':
        return (
          <>
            <Rect x={3} y={4.5} width={18} height={16.5} rx={3} {...p} />
            <Path d="M3 9.5h18M8 2.5v4M16 2.5v4" {...p} />
            <Path d="M7.5 13.5h.01M12 13.5h.01M16.5 13.5h.01M7.5 17h.01M12 17h.01" {...p} strokeWidth={2.6} />
          </>
        );
      case 'star':
        return (
          <Path
            d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"
            fill={color}
          />
        );
      case 'briefcase':
        return (
          <>
            <Rect x={3} y={7} width={18} height={13} rx={2.5} {...p} />
            <Path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7" {...p} />
          </>
        );
      case 'weightLoss':
        return (
          <>
            <Path d="M5 8.5A2.5 2.5 0 0 1 7.5 6h9A2.5 2.5 0 0 1 19 8.5V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" {...p} />
            <Path d="M9 6V5a3 3 0 0 1 6 0v1" {...p} />
            <Path d="M9 12.5a3 3 0 0 1 6 0" {...p} />
            <Path d="M12 12.5l1.4-1.6" {...p} />
          </>
        );
      case 'diabetesDrop':
        return (
          <>
            <Path d="M12 2.8S5.5 10 5.5 14.2a6.5 6.5 0 0 0 9.2 5.9" {...p} />
            <Path d="M12 2.8s3.6 4 5.3 7.6" {...p} />
            <Path d="M17.5 12.5l3.5 2v4l-3.5 2-3.5-2v-4z" {...p} />
            <Path d="M14 14.5l3.5 2 3.5-2M17.5 16.5v4" {...p} />
          </>
        );
      case 'kidneys':
        return (
          <>
            <Path d="M10 9.5V21M14 9.5V21" {...p} />
            <Path d="M10 9.5C10 6 8.6 3.5 6.5 3.5S3 5.6 3 8.3c0 2.4 1.4 4.6 3.6 4.6 1.6 0 2.4-1 3.4-2.2" {...p} />
            <Path d="M14 9.5c0-3.5 1.4-6 3.5-6S21 5.6 21 8.3c0 2.4-1.4 4.6-3.6 4.6-1.6 0-2.4-1-3.4-2.2" {...p} />
          </>
        );
      case 'dumbbell':
        return (
          <>
            <Path d="M9.2 14.8l5.6-5.6" {...p} />
            <Path d="M4.6 15.4l4 4M6.4 13.6l4 4M13.6 6.4l4 4M15.4 4.6l4 4" {...p} />
            <Path d="M3 17l4 4M17 3l4 4" {...p} />
          </>
        );
      case 'filter':
        return <Path d="M3.5 4.5h17l-6.5 8v6l-4 2v-8z" {...p} />;
      case 'video':
        return (
          <>
            <Rect x={2.5} y={6} width={13} height={12} rx={2.5} {...p} />
            <Path d="M15.5 10.5l5-3v9l-5-3" {...p} />
          </>
        );
      case 'info':
        return (
          <>
            <Circle cx={12} cy={12} r={9.5} {...p} />
            <Path d="M12 11v5.5M12 7.6h.01" {...p} />
          </>
        );
      case 'help':
        return (
          <>
            <Circle cx={12} cy={12} r={9.5} {...p} />
            <Path d="M9.3 9.3a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.4-2.7 4" {...p} />
            <Path d="M12 17.4h.01" {...p} />
          </>
        );
      case 'privacy':
        return (
          <>
            <Path d="M11 21c-4.2-1.3-7-4.8-7-9.4V5.4L11 3l7 2.4v3" {...p} />
            <Circle cx={16.5} cy={16.5} r={4.5} {...p} />
            <Path d="M16.5 16v2.5M16.5 14.3h.01" {...p} />
          </>
        );
      case 'logout':
        return (
          <>
            <Path d="M14 4.5V4a1.5 1.5 0 0 0-1.5-1.5h-7A1.5 1.5 0 0 0 4 4v16a1.5 1.5 0 0 0 1.5 1.5h7A1.5 1.5 0 0 0 14 20v-.5" {...p} />
            <Path d="M9.5 12h11M17 8.5l3.5 3.5-3.5 3.5" {...p} />
          </>
        );
      case 'creditCard':
        return (
          <>
            <Rect x={2.5} y={5} width={19} height={14} rx={2.5} {...p} />
            <Path d="M2.5 10h19M6.5 15h3" {...p} />
          </>
        );
      case 'wallet':
        return (
          <>
            <Path d="M19 7V5.5A1.5 1.5 0 0 0 17.5 4h-12A2.5 2.5 0 0 0 3 6.5v11A2.5 2.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" {...p} />
            <Path d="M3 6.5A2.5 2.5 0 0 0 5.5 9H20a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-3.5a2.5 2.5 0 0 1 0-5" {...p} />
          </>
        );
      case 'copy':
        return (
          <>
            <Rect x={8} y={8} width={12.5} height={13} rx={2.5} {...p} />
            <Path d="M16 8V5.5A2 2 0 0 0 14 3.5H6A2.5 2.5 0 0 0 3.5 6v8.5a2 2 0 0 0 2 2H8" {...p} />
          </>
        );
      case 'waist':
        return (
          <>
            <Path d="M7 3c-2 3-2 6 0 9s2 6 0 9" {...p} />
            <Path d="M17 3c2 3 2 6 0 9s-2 6 0 9" {...p} />
            <Path d="M10.5 9.5v1.5M13.5 9.5v1.5" {...p} />
          </>
        );
      case 'location':
        return (
          <>
            <Path d="M12 21.5s7-6.3 7-12a7 7 0 0 0-14 0c0 5.7 7 12 7 12z" {...p} />
            <Circle cx={12} cy={9.5} r={2.6} {...p} />
          </>
        );
      case 'mic':
        return (
          <>
            <Rect x={9} y={2.5} width={6} height={11.5} rx={3} {...p} />
            <Path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v4M8.5 21.5h7" {...p} />
          </>
        );
      case 'micOff':
        return (
          <>
            <Path d="M15 9.5V5.5a3 3 0 0 0-5.6-1.5M9 9v2a3 3 0 0 0 4.7 2.5" {...p} />
            <Path d="M18.5 11a6.5 6.5 0 0 1-1.1 3.6M5.5 11a6.5 6.5 0 0 0 10 5.5M12 17.5v4M8.5 21.5h7M3.5 3.5l17 17" {...p} />
          </>
        );
      case 'videoOff':
        return (
          <>
            <Path d="M15.5 13.5v2A2.5 2.5 0 0 1 13 18H5a2.5 2.5 0 0 1-2.5-2.5v-7A2.5 2.5 0 0 1 5 6h1M10 6h3a2.5 2.5 0 0 1 2.5 2.5V10l5-3v9" {...p} />
            <Path d="M3 3l18 18" {...p} />
          </>
        );
      case 'phoneDown':
        return (
          <Path
            d="M3.2 13.6c-.5-.5-.6-1.4 0-2C5.7 9.2 8.8 8 12 8s6.3 1.2 8.8 3.6c.6.6.5 1.5 0 2l-1.6 1.6c-.5.5-1.3.5-1.8.1l-1.9-1.5c-.4-.3-.6-.8-.5-1.3l.2-1.4A10 10 0 0 0 12 10.6c-1.1 0-2.2.2-3.2.5l.2 1.4c.1.5-.1 1-.5 1.3l-1.9 1.5c-.5.4-1.3.4-1.8-.1z"
            fill={color}
          />
        );
      case 'cameraFlip':
        return (
          <>
            <Path d="M4 8.5A2 2 0 0 1 6 6.5h1.8l1.4-2h5.6l1.4 2H18a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" {...p} />
            <Path d="M9 12.2a3 3 0 0 1 5.2-1.6M15 13a3 3 0 0 1-5.2 1.6M14.6 9.3v1.6H13M9.4 16v-1.6H11" {...p} />
          </>
        );
      case 'bell':
        return (
          <>
            <Path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" {...p} />
            <Path d="M10 20.5a2 2 0 0 0 4 0" {...p} />
          </>
        );
      case 'document':
        return (
          <>
            <Path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z" {...p} />
            <Path d="M14 3v3.5A1.5 1.5 0 0 0 15.5 8H19M9 12.5h6M9 16h4" {...p} />
          </>
        );
      case 'download':
        return (
          <>
            <Path d="M12 4v11M7 10.5l5 5 5-5" {...p} />
            <Path d="M4.5 19.5h15" {...p} />
          </>
        );
      case 'certificate':
        return (
          <>
            <Path d="M13.5 21H7a2.5 2.5 0 0 1-2.5-2.5v-13A2.5 2.5 0 0 1 7 3h7l4.5 4.5V11" {...p} />
            <Path d="M14 3v3a1.5 1.5 0 0 0 1.5 1.5h3M8 9h4M8 12.5h5M8 16h3" {...p} />
            <Circle cx={17} cy={15.5} r={2.6} {...p} />
            <Path d="M15.6 17.7l-.8 3.8 2.2-1.2 2.2 1.2-.8-3.8" {...p} />
          </>
        );
      case 'upload':
        return (
          <>
            <Path d="M12 15.5V4M7.5 8.5L12 4l4.5 4.5" {...p} />
            <Path d="M4.5 14.5v3a2.5 2.5 0 0 0 2.5 2.5h10a2.5 2.5 0 0 0 2.5-2.5v-3" {...p} />
          </>
        );
      case 'coins':
        return (
          <>
            <Path d="M4 7.5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5S13.3 5 10 5 4 6.1 4 7.5z" {...p} />
            <Path d="M4 7.5v4c0 1.4 2.7 2.5 6 2.5 1 0 1.9-.1 2.7-.3M16 7.5v2.8" {...p} />
            <Path d="M4 11.5v4c0 1.4 2.7 2.5 6 2.5 1 0 1.9-.1 2.7-.3" {...p} />
            <Path d="M14 13c0 1.2 1.8 2 4 2s4-.8 4-2-1.8-2-4-2-4 .8-4 2zM14 13v5c0 1.2 1.8 2 4 2s4-.8 4-2v-5M14 15.5c0 1.2 1.8 2 4 2s4-.8 4-2" {...p} />
          </>
        );
      case 'clock':
        return (
          <>
            <Circle cx={12} cy={12} r={8.5} {...p} />
            <Path d="M12 7.5V12l3 2" {...p} />
          </>
        );
      case 'trash':
        return (
          <>
            <Path d="M4.5 6.5h15M9.5 6.5V4.8c0-.7.6-1.3 1.3-1.3h2.4c.7 0 1.3.6 1.3 1.3v1.7" {...p} />
            <Path d="M6.5 6.5l.8 12.2c.1 1 .9 1.8 2 1.8h5.4c1 0 1.9-.8 2-1.8l.8-12.2M10 10.5v6M14 10.5v6" {...p} />
          </>
        );
      case 'stethoscope':
        return (
          <>
            <Path d="M6 3.5H5a1 1 0 0 0-1 1V9a5 5 0 0 0 10 0V4.5a1 1 0 0 0-1-1h-1" {...p} />
            <Path d="M9 14v1.5a5 5 0 0 0 10 0V14" {...p} />
            <Circle cx={19} cy={11.5} r={2.3} {...p} />
          </>
        );
      case 'check':
        return <Path d="M5 12.5l4.5 4.5L19 7.5" {...p} />;
      case 'chevronRight':
        return <Path d="M9 6l6 6-6 6" {...p} />;
      case 'plus':
        return <Path d="M12 5v14M5 12h14" {...p} />;
      case 'close':
        return <Path d="M6.5 6.5l11 11M17.5 6.5l-11 11" {...p} />;
      case 'pencil':
        return (
          <>
            <Path d="M15.5 4.5l4 4L9 19H5v-4z" {...p} />
            <Path d="M13 7l4 4" {...p} />
          </>
        );
      case 'shield':
        return (
          <>
            <Path d="M12 2.5l8 3v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z" {...p} />
            <Path d="M8.5 12l2.5 2.5 4.5-5" {...p} />
          </>
        );
    }
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {body()}
    </Svg>
  );
}

export function GoogleLogo({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <Path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </Svg>
  );
}

export function AppleLogo({ size = 22, color = '#000' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill={color}
        d="M16.37 1.43c0 1.14-.49 2.27-1.18 3.08-.74.9-1.99 1.57-2.99 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.57-2.27 1.21-2.98.8-.94 2.14-1.64 3.25-1.68.03.13.05.28.05.43zm4.56 15.71c-.03.07-.46 1.58-1.52 3.12-.94 1.34-1.94 2.71-3.43 2.71-1.52 0-1.9-.88-3.63-.88-1.7 0-2.3.91-3.67.91-1.38 0-2.33-1.26-3.43-2.8-1.29-1.82-2.32-4.63-2.32-7.28 0-4.28 2.8-6.55 5.55-6.55 1.45 0 2.68.95 3.6.95.87 0 2.22-1.01 3.9-1.01.61 0 2.89.06 4.37 2.19-.13.09-2.38 1.37-2.38 4.19 0 3.26 2.85 4.42 2.96 4.45z"
      />
    </Svg>
  );
}

export function CheckBadge({ size = 20, color = colors.success }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={11} fill={color} />
      <Path
        d="M7.5 12.5l3 3 6-6.5"
        stroke="#fff"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
