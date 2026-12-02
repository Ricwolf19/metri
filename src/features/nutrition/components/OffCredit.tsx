import { TextLink } from '@/components/ui';
import { useT } from '@/i18n';
import { openExternal } from '@/lib/open-external';

/** Where the credit points: Open Food Facts itself, whose contributors wrote the data. */
const OFF_URL = 'https://world.openfoodfacts.org';

/**
 * The Open Food Facts credit the ODbL asks for wherever one of its products shows: the scanner and
 * a packaged food's detail (`ATTRIBUTION.md`). A link out, never a request from the app.
 */
export const OffCredit = ({ className }: { className?: string }) => {
  const t = useT();
  return (
    <TextLink
      label={t('barcode.credit')}
      onPress={() => openExternal(OFF_URL)}
      center
      className={`min-h-11 justify-center ${className ?? ''}`}
    />
  );
};
