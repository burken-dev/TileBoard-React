import { translate } from '../i18n/translations';

interface ConfigNotFoundProps {
  name: string;
  locale?: string;
}

export default function ConfigNotFound({ name, locale }: ConfigNotFoundProps) {
  return (
    <div className="config-error">
      <h1>{translate(locale, 'config.errorTitle')}</h1>
      <p>{translate(locale, 'config.notFoundBody', { name })}</p>
      <button onClick={() => window.location.reload()}>{translate(locale, 'config.reload')}</button>
    </div>
  );
}
