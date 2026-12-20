import { translate } from '../i18n/translations';

interface ConfigErrorProps {
  errors: string[];
  locale?: string;
}

export default function ConfigError({ errors, locale }: ConfigErrorProps) {
  return (
    <div className="config-error">
      <h1>{translate(locale, 'config.errorTitle')}</h1>
      {errors.map((error) => (
        <p key={error}>{error}</p>
      ))}
      <button onClick={() => window.location.reload()}>{translate(locale, 'config.reload')}</button>
    </div>
  );
}
