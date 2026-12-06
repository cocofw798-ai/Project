import { en, type MessageKey } from "./en";

const dictionaries = { en } as const;
export type InterfaceLanguage = keyof typeof dictionaries;
export const INTERFACE_LANGUAGES: { id: InterfaceLanguage; label: string }[] = [{ id: "en", label: "English" }];

let current: InterfaceLanguage = "en";
export function setLanguage(lang: InterfaceLanguage) {
  current = dictionaries[lang] ? lang : "en";
}
export function t(key: MessageKey): string {
  return dictionaries[current][key] ?? en[key] ?? key;
}
