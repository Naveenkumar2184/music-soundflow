import React from 'react';
import Svg, { Circle, Line, Path, Polygon, Rect } from 'react-native-svg';

export type AppIconName =
  | 'home'
  | 'home-outline'
  | 'search'
  | 'search-outline'
  | 'heart'
  | 'heart-outline'
  | 'play'
  | 'pause'
  | 'play-skip-forward'
  | 'play-skip-back'
  | 'shuffle'
  | 'repeat'
  | 'chevron-back'
  | 'chevron-forward'
  | 'chevron-up'
  | 'chevron-down'
  | 'arrow-back'
  | 'ellipsis-horizontal'
  | 'ellipsis-vertical'
  | 'musical-notes'
  | 'musical-notes-outline'
  | 'person'
  | 'person-outline'
  | 'disc'
  | 'disc-outline'
  | 'close'
  | 'close-circle'
  | 'close-circle-outline'
  | 'add'
  | 'add-circle-outline'
  | 'play-circle-outline'
  | 'trash-outline'
  | 'pencil-outline'
  | 'list'
  | 'logo-google';

interface AppIconProps {
  name: AppIconName;
  size?: number;
  color?: string;
}

export function AppIcon({ name, size = 22, color = '#F7FAF2' }: AppIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {renderIcon(name, color)}
    </Svg>
  );
}

function renderIcon(name: AppIconName, color: string) {
  switch (name) {
    case 'home':
      return (
        <Path
          d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5Z"
          fill={color}
        />
      );
    case 'home-outline':
      return (
        <Path
          d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5Z"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'search':
    case 'search-outline':
      return (
        <>
          <Circle cx={11} cy={11} r={7} stroke={color} strokeWidth={2.2} />
          <Line x1={16.5} y1={16.5} x2={21} y2={21} stroke={color} strokeWidth={2.2} strokeLinecap="round" />
        </>
      );
    case 'heart':
      return (
        <Path
          d="M12 21s-7-4.5-9.3-8.6C1 9.2 2.7 5.5 6.4 5c2.2-.3 4.3.8 5.6 2.6C13.3 5.8 15.4 4.7 17.6 5c3.7.5 5.4 4.2 3.7 7.4C19 16.5 12 21 12 21Z"
          fill={color}
        />
      );
    case 'heart-outline':
      return (
        <Path
          d="M12 20.5s-7-4.4-9.2-8.4C1.2 9.1 2.8 5.6 6.4 5.1c2.1-.3 4.2.8 5.6 2.6 1.4-1.8 3.5-2.9 5.6-2.6 3.6.5 5.2 4 3.6 7-2.2 4-9.2 8.4-9.2 8.4Z"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case 'play':
      return <Polygon points="7,4 20,12 7,20" fill={color} />;
    case 'pause':
      return (
        <>
          <Rect x={6} y={4} width={4.5} height={16} rx={1.5} fill={color} />
          <Rect x={13.5} y={4} width={4.5} height={16} rx={1.5} fill={color} />
        </>
      );
    case 'play-skip-forward':
      return (
        <>
          <Polygon points="5,5 15,12 5,19" fill={color} />
          <Rect x={17} y={5} width={2.5} height={14} rx={1} fill={color} />
        </>
      );
    case 'play-skip-back':
      return (
        <>
          <Rect x={4.5} y={5} width={2.5} height={14} rx={1} fill={color} />
          <Polygon points="19,5 9,12 19,19" fill={color} />
        </>
      );
    case 'shuffle':
      return (
        <>
          <Path d="M16 3h5v5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M4 20L21 3" stroke={color} strokeWidth={2} strokeLinecap="round" />
          <Path d="M21 16v5h-5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M15 15l6 6" stroke={color} strokeWidth={2} strokeLinecap="round" />
          <Path d="M4 4l5 5" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </>
      );
    case 'repeat':
      return (
        <>
          <Path d="M17 2l4 4-4 4" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M3 11v-1a4 4 0 0 1 4-4h14" stroke={color} strokeWidth={2} strokeLinecap="round" />
          <Path d="M7 22l-4-4 4-4" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M21 13v1a4 4 0 0 1-4 4H3" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </>
      );
    case 'chevron-back':
      return <Path d="M15 18l-6-6 6-6" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />;
    case 'chevron-forward':
      return <Path d="M9 18l6-6-6-6" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />;
    case 'chevron-up':
      return <Path d="M18 15l-6-6-6 6" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />;
    case 'chevron-down':
      return <Path d="M6 9l6 6 6-6" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />;
    case 'arrow-back':
      return (
        <>
          <Line x1={19} y1={12} x2={5} y2={12} stroke={color} strokeWidth={2.2} strokeLinecap="round" />
          <Path d="M11 6l-6 6 6 6" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'ellipsis-horizontal':
      return (
        <>
          <Circle cx={5} cy={12} r={1.8} fill={color} />
          <Circle cx={12} cy={12} r={1.8} fill={color} />
          <Circle cx={19} cy={12} r={1.8} fill={color} />
        </>
      );
    case 'ellipsis-vertical':
      return (
        <>
          <Circle cx={12} cy={5} r={1.8} fill={color} />
          <Circle cx={12} cy={12} r={1.8} fill={color} />
          <Circle cx={12} cy={19} r={1.8} fill={color} />
        </>
      );
    case 'musical-notes':
    case 'musical-notes-outline':
      return (
        <>
          <Path d="M9 18V6l11-2v12" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={6.5} cy={18} r={2.5} stroke={color} strokeWidth={2} fill={name === 'musical-notes' ? color : 'none'} />
          <Circle cx={17.5} cy={16} r={2.5} stroke={color} strokeWidth={2} fill={name === 'musical-notes' ? color : 'none'} />
        </>
      );
    case 'person':
    case 'person-outline':
      return (
        <>
          <Circle cx={12} cy={8} r={4} stroke={color} strokeWidth={2} fill={name === 'person' ? color : 'none'} />
          <Path
            d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            fill={name === 'person' ? color : 'none'}
          />
        </>
      );
    case 'disc':
    case 'disc-outline':
      return (
        <>
          <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={2} />
          <Circle cx={12} cy={12} r={2.5} stroke={color} strokeWidth={2} fill={name === 'disc' ? color : 'none'} />
        </>
      );
    case 'close':
      return (
        <>
          <Line x1={6} y1={6} x2={18} y2={18} stroke={color} strokeWidth={2.2} strokeLinecap="round" />
          <Line x1={18} y1={6} x2={6} y2={18} stroke={color} strokeWidth={2.2} strokeLinecap="round" />
        </>
      );
    case 'close-circle':
    case 'close-circle-outline':
      return (
        <>
          <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={2} />
          <Line x1={9} y1={9} x2={15} y2={15} stroke={color} strokeWidth={2} strokeLinecap="round" />
          <Line x1={15} y1={9} x2={9} y2={15} stroke={color} strokeWidth={2} strokeLinecap="round" />
        </>
      );
    case 'add':
      return (
        <>
          <Line x1={12} y1={5} x2={12} y2={19} stroke={color} strokeWidth={2.2} strokeLinecap="round" />
          <Line x1={5} y1={12} x2={19} y2={12} stroke={color} strokeWidth={2.2} strokeLinecap="round" />
        </>
      );
    case 'add-circle-outline':
    case 'play-circle-outline':
      return (
        <>
          <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={2} />
          {name === 'add-circle-outline' ? (
            <>
              <Line x1={12} y1={8} x2={12} y2={16} stroke={color} strokeWidth={2} strokeLinecap="round" />
              <Line x1={8} y1={12} x2={16} y2={12} stroke={color} strokeWidth={2} strokeLinecap="round" />
            </>
          ) : (
            <Polygon points="10,8 17,12 10,16" fill={color} />
          )}
        </>
      );
    case 'trash-outline':
      return (
        <>
          <Path d="M4 7h16" stroke={color} strokeWidth={2} strokeLinecap="round" />
          <Path d="M9 7V4h6v3" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M6 7l1 13h10l1-13" stroke={color} strokeWidth={2} strokeLinejoin="round" />
        </>
      );
    case 'pencil-outline':
      return (
        <Path
          d="M16.5 3.5l4 4L8 20H4v-4L16.5 3.5Z"
          stroke={color}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      );
    case 'list':
      return (
        <>
          <Line x1={8} y1={6} x2={20} y2={6} stroke={color} strokeWidth={2} strokeLinecap="round" />
          <Line x1={8} y1={12} x2={20} y2={12} stroke={color} strokeWidth={2} strokeLinecap="round" />
          <Line x1={8} y1={18} x2={20} y2={18} stroke={color} strokeWidth={2} strokeLinecap="round" />
          <Circle cx={4.5} cy={6} r={1} fill={color} />
          <Circle cx={4.5} cy={12} r={1} fill={color} />
          <Circle cx={4.5} cy={18} r={1} fill={color} />
        </>
      );
    case 'logo-google':
      return (
        <Path
          d="M21 12.2c0-.7-.1-1.3-.2-2H12v3.8h5c-.2 1.2-.9 2.2-1.9 2.9v2.4h3.1c1.8-1.7 2.8-4.1 2.8-7.1Z"
          fill={color}
        />
      );
  }
}
