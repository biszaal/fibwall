import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { HOLD_MS, holdCompleted } from '../game/clock';
import { buzz } from './haptics';
import { theme, ui } from './theme';

export function HoldToReveal({
  label,
  enabled,
  onRevealed,
}: {
  label: string;
  enabled: boolean;
  onRevealed: () => void;
}) {
  const [progress, setProgress] = useState(0);
  const frame = useRef(0);
  const done = useRef(false);

  function stop() {
    cancelAnimationFrame(frame.current);
    if (!done.current) setProgress(0);
  }

  function start() {
    done.current = false;
    const began = performance.now();
    const tick = () => {
      const elapsed = performance.now() - began;
      setProgress(Math.min(1, elapsed / HOLD_MS));
      if (holdCompleted(elapsed)) {
        done.current = true;
        void buzz('medium', enabled);
        onRevealed();
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }

  return (
    <View style={{ alignItems: 'center', gap: 18 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPressIn={start}
        onPressOut={stop}
        style={{
          width: 196,
          height: 196,
          borderRadius: 98,
          backgroundColor: theme.card,
          borderWidth: 1,
          borderColor: theme.line,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: `${Math.round(progress * 100)}%`,
            backgroundColor: theme.truthSoft,
          }}
        />
        <Text style={[ui.buttonLabel, { fontSize: 22 }]}>Hold</Text>
      </Pressable>
      <Text style={[ui.soft, { textAlign: 'center' }]}>{label}</Text>
    </View>
  );
}
