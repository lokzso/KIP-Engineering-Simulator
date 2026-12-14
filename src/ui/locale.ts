/** Типизированный словарь основных действий. Остальные строки переносятся по разделам. */
const ru = {
  start: "Запустить",
  stop: "Остановить",
  library: "Библиотека",
  meter: "Мультиметр",
  props: "Свойства",
  practice: "Практика",
  project: "Новый проект",
  save: "Сохранить",
};
export type Messages = Record<keyof typeof ru, string>;
const locales: Record<string, Messages> = { ru };
export const t = locales[document.documentElement.lang] ?? ru;
