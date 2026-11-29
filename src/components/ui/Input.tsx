import { forwardRef, useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';

import { SearchIcon } from '@/components/icons';
import { useT } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { useTheme } from '@/theme/theme-context';

import { CONTROL_FONT_SCALE } from './typography';

/**
 * No `placeholder`: a field's name is its `label` and guidance or an example
 * is its `hint` — both wrap under any font scale and in Spanish, while a
 * placeholder was cut off on a small phone and gone as soon as anything was
 * typed. A field with no visible label passes `accessibilityLabel`.
 */
type Props = Omit<TextInputProps, 'placeholder'> & {
  label?: string;
  error?: string;
  hint?: string;
  rightSlot?: React.ReactNode;
  secureToggle?: boolean;
  /** Read-only informational field: muted, not focusable, no secure toggle. */
  disabled?: boolean;
  /**
   * Makes it a search field: a magnifier inside it and this SHORT text
   * ("Search exercises") as its placeholder and spoken name — the one place
   * the platforms put a placeholder.
   */
  search?: string;
};

/** How long the last typed character of a secure field stays readable. */
const TAIL_REVEAL_MS = 1300;

export const Input = forwardRef<TextInput, Props>(function Input(
  {
    label,
    error,
    hint,
    rightSlot,
    secureToggle,
    secureTextEntry,
    className,
    value,
    onChangeText,
    disabled,
    search,
    ...rest
  },
  ref,
) {
  const t = useT();
  const { field } = useNumberFormat();
  const { muted, textSelection } = useTheme();
  const [hidden, setHidden] = useState(!!secureTextEntry);
  const [focused, setFocused] = useState(false);
  const showToggle = (secureToggle ?? !!secureTextEntry) && !disabled;

  // Secure fields mask in JS (not natively) so the last typed character can
  // stay visible for a beat — typing feedback without exposing the whole value.
  const masked = !!secureTextEntry && hidden;
  const [tailVisible, setTailVisible] = useState(false);
  const tailTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (tailTimer.current) clearTimeout(tailTimer.current);
    },
    [],
  );

  // A decimal field writes the lifter's decimal separator, whichever one its
  // text was seeded or typed with (`parseDecimal` reads either back).
  const shown = rest.keyboardType === 'decimal-pad' && value != null ? field(value) : value;
  const raw = value ?? '';
  const display = masked
    ? tailVisible && raw.length
      ? '•'.repeat(raw.length - 1) + raw.slice(-1)
      : '•'.repeat(raw.length)
    : raw;

  const handleChange = (txt: string) => {
    if (!masked) {
      onChangeText?.(txt);
      return;
    }
    // Reconstruct the real value from the masked display: growth appends the
    // newly typed characters, shrinkage truncates from the end.
    const next = txt.length >= raw.length ? raw + txt.slice(raw.length) : raw.slice(0, txt.length);
    onChangeText?.(next);
    if (txt.length > raw.length) {
      setTailVisible(true);
      if (tailTimer.current) clearTimeout(tailTimer.current);
      tailTimer.current = setTimeout(() => setTailVisible(false), TAIL_REVEAL_MS);
    }
  };

  return (
    <View className="w-full">
      {label ? (
        <Text
          maxFontSizeMultiplier={CONTROL_FONT_SCALE}
          // The field below carries this as its name; read once, not twice.
          importantForAccessibility="no"
          accessibilityElementsHidden
          className="mb-1.5 font-mono-medium text-xs uppercase tracking-wider text-ink-300"
        >
          {label}
        </Text>
      ) : null}

      <View
        className={[
          'w-full flex-row items-center rounded-field border px-4',
          disabled ? 'border-ink-700 bg-ink-850' : 'bg-ink-900',
          disabled
            ? ''
            : error
              ? 'border-red-500'
              : focused
                ? 'border-brand/60'
                : // ink-500: a field's edge must read (3:1) against the screen; 600 was 1.39.
                  'border-ink-500',
        ].join(' ')}
      >
        {search ? (
          <View className="mr-2.5">
            <SearchIcon color={muted} size={18} />
          </View>
        ) : null}
        <TextInput
          ref={ref}
          maxFontSizeMultiplier={CONTROL_FONT_SCALE}
          placeholder={search}
          placeholderTextColor={muted}
          returnKeyType={search ? 'search' : undefined}
          {...textSelection}
          // The visible label above is a sibling, not the field's name: name the
          // field itself (a caller's own label still wins through `rest`).
          accessibilityLabel={label ?? search}
          // Masking happens in JS above; the native flag would hide the tail too.
          secureTextEntry={false}
          autoCorrect={masked ? false : rest.autoCorrect}
          autoCapitalize={masked ? 'none' : rest.autoCapitalize}
          {...rest}
          editable={disabled ? false : rest.editable}
          // Only secure fields go through the JS mask; plain inputs keep their
          // original (possibly uncontrolled) value handling.
          value={secureTextEntry ? display : shown}
          onChangeText={secureTextEntry ? handleChange : onChangeText}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          className={[
            'flex-1 py-3 text-base',
            disabled ? 'text-ink-400' : 'text-ink-50',
            className ?? '',
          ].join(' ')}
        />
        {showToggle ? (
          <Pressable
            hitSlop={8}
            onPress={() => setHidden((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? t('input.showPassword') : t('input.hidePassword')}
          >
            <Text
              maxFontSizeMultiplier={CONTROL_FONT_SCALE}
              className="font-mono-medium text-xs uppercase tracking-wider text-brand"
            >
              {hidden ? t('input.show') : t('input.hide')}
            </Text>
          </Pressable>
        ) : (
          rightSlot
        )}
      </View>

      {error ? (
        <Text className="mt-1.5 text-xs text-red-400">{error}</Text>
      ) : hint ? (
        <Text className="mt-1.5 text-xs text-ink-400">{hint}</Text>
      ) : null}
    </View>
  );
});
