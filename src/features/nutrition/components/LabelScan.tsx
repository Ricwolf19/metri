import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { BlockingOverlay, Button, SectionLabel } from '@/components/ui';
import { BODY_TEXT, HINT_TEXT } from '@/components/ui/typography';
import { CapturePermission } from '@/features/photos/components/CapturePermission';
import { pickFromLibrary } from '@/features/photos/capture';
import { useT, type TranslationKey } from '@/i18n';
import { announce } from '@/lib/announce';
import { captureError } from '@/lib/telemetry';
import { useBlockingTask } from '@/lib/useBlockingTask';

import { readLabelPhoto } from '../label-ocr';
import { labelFields, type LabelFields, type LabelReading } from '../label-parse';

type Field = keyof LabelFields;

/** The form's nutrient fields, in its order; the serving is optional on any label. */
const NUTRIENT_FIELDS: readonly Exclude<Field, 'serving'>[] = [
  'kcal',
  'protein',
  'carbs',
  'fat',
  'fiber',
];

const FIELD_NAME: Record<Field, TranslationKey> = {
  kcal: 'labelScan.field.kcal',
  protein: 'labelScan.field.protein',
  carbs: 'labelScan.field.carbs',
  fat: 'labelScan.field.fat',
  fiber: 'labelScan.field.fiber',
  serving: 'labelScan.field.serving',
};

type Outcome = { kind: 'read'; reading: LabelReading } | { kind: 'nothing' } | { kind: 'failed' };

/**
 * "Scan the label" on the New food form: a photo of the nutrition table (the camera, inline
 * like the program QR scan, or a photo picked from the gallery) is read on the phone
 * (`label-ocr.ts`, then `readLabel`) and DELETED right after, read or not. What was read goes
 * to `onRead`, which fills the form's fields and tags them; nothing is saved — the lifter checks
 * the numbers against the package and saves. A photo with no table says so and fills nothing.
 */
export const LabelScan = ({ onRead }: { onRead: (reading: LabelReading) => void }) => {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [shooting, setShooting] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const blocking = useBlockingTask<'reading'>();

  const names = (fields: readonly Field[]) => fields.map((f) => t(FIELD_NAME[f])).join(', ');

  const read = (uri: string) =>
    blocking.start('reading', async () => {
      let reading: LabelReading;
      try {
        reading = await readLabelPhoto(uri);
      } catch (e) {
        captureError(e);
        setOutcome({ kind: 'failed' });
        announce(t('labelScan.failed'));
        return;
      }
      const fields = labelFields(reading);
      if (!NUTRIENT_FIELDS.some((f) => fields[f] !== undefined)) {
        setOutcome({ kind: 'nothing' });
        announce(t('labelScan.nothing'));
        return;
      }
      onRead(reading);
      setOutcome({ kind: 'read', reading });
      announce(
        t('labelScan.read', {
          fields: names((Object.keys(fields) as Field[]).filter((f) => fields[f] !== undefined)),
        }),
      );
    });

  const openCamera = () => {
    setReady(false);
    setOpen(true);
    if (permission && !permission.granted && permission.canAskAgain) void requestPermission();
  };

  const shoot = async () => {
    const cam = camera.current;
    if (!cam || shooting) return;
    setShooting(true);
    try {
      const shot = await cam.takePictureAsync({ quality: 0.9 });
      setOpen(false);
      if (shot?.uri) read(shot.uri);
    } catch (e) {
      captureError(e);
      setOpen(false);
      setOutcome({ kind: 'failed' });
    } finally {
      setShooting(false);
    }
  };

  const pick = async () => {
    const uri = await pickFromLibrary();
    if (uri) read(uri);
  };

  const result = (() => {
    if (!outcome) return null;
    if (outcome.kind !== 'read') {
      return (
        <Text className={BODY_TEXT}>
          {t(outcome.kind === 'nothing' ? 'labelScan.nothing' : 'labelScan.failed')}
        </Text>
      );
    }
    const { reading } = outcome;
    const fields = labelFields(reading);
    const filled = (Object.keys(FIELD_NAME) as Field[]).filter((f) => fields[f] !== undefined);
    const missing = NUTRIENT_FIELDS.filter((f) => fields[f] === undefined);
    return (
      // The dot is the legend of the tag each filled field carries (`SourceTag`).
      <View className="flex-row items-start gap-2 rounded-field border border-info/25 bg-info/5 p-3">
        <View className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-info" />
        <View className="flex-1 gap-1">
          <Text className={BODY_TEXT}>{t('labelScan.read', { fields: names(filled) })}</Text>
          {missing.length ? (
            <Text className={HINT_TEXT}>{t('labelScan.missing', { fields: names(missing) })}</Text>
          ) : null}
          {reading.fromServing && reading.servingG != null ? (
            <Text className={HINT_TEXT}>
              {t('labelScan.fromServing', { grams: reading.servingG })}
            </Text>
          ) : null}
          {reading.perMl ? <Text className={HINT_TEXT}>{t('labelScan.perMl')}</Text> : null}
          {reading.basisAssumed ? (
            <Text className={HINT_TEXT}>{t('labelScan.assumed100')}</Text>
          ) : null}
        </View>
      </View>
    );
  })();

  return (
    <>
      <SectionLabel label={t('labelScan.title')} hint={t('labelScan.body')} />
      {/* A section of the New food form, on the page like its fields: in a card, the result's
          own box sat inside a second one (owner's call, 2026-12-03). */}
      <View className="gap-3">
        {open ? (
          <>
            <View
              className="w-full overflow-hidden rounded-card bg-ink-900"
              style={{ aspectRatio: 3 / 4 }}
            >
              {!permission ? null : permission.granted ? (
                <CameraView
                  ref={camera}
                  style={{ flex: 1 }}
                  facing="back"
                  mode="picture"
                  onCameraReady={() => setReady(true)}
                />
              ) : (
                <CapturePermission
                  permission={permission}
                  request={requestPermission}
                  body={t('labelScan.permBody')}
                />
              )}
            </View>
            <Text className={HINT_TEXT}>{t('labelScan.frameHint')}</Text>
            <Button
              label={t('labelScan.take')}
              variant="brand"
              disabled={!permission?.granted || !ready}
              loading={shooting}
              onPress={() => void shoot()}
            />
            <Button label={t('common.cancel')} variant="ghost" onPress={() => setOpen(false)} />
          </>
        ) : (
          <>
            {result}
            <Button
              label={t(outcome ? 'labelScan.again' : 'labelScan.camera')}
              variant="secondary"
              onPress={openCamera}
            />
            <Button label={t('labelScan.gallery')} variant="ghost" onPress={() => void pick()} />
          </>
        )}
      </View>
      <BlockingOverlay
        visible={blocking.busy !== null}
        onShow={blocking.onShow}
        label={t('labelScan.reading')}
      />
    </>
  );
};
