import './styles/global.css';
import '@digdir/digdir-design/digdir/web';
export { MinidAlert } from './components/alert.component.ts';
export { MinidCodeInputOld } from './components/code-input-old.component.ts';
export { MinidCodeInput } from './components/code-input.component.ts';
export { MinidCountdown } from './components/countdown.component.ts';
export { MinidIcon } from './components/icon/icon.component.ts';
export { MinidLanguageSelector } from './components/language-selector.component.ts';
export { MinidPhoneInput } from './components/phone-input.component.ts';
export { MinidQrCode } from './components/qr-code.component.ts';
export { MinidStepIndicator } from './components/step-indicator.component.ts';
export { MinidTextfield } from './components/textfield.component.ts';

export * from './events/events.ts';
export * from './utilities/countries.ts';
export { setTranslations } from './utilities/translations.ts';
export type { ComponentTranslations } from './utilities/translations.ts';
