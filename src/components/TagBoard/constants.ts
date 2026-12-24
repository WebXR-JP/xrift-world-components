/**
 * TagBoard 関連の定数定義
 */
import type { Language } from "../../contexts/LanguageContext";
import { type Tag } from "./types";

export const DEFAULT_COLUMNS = 3;

interface DefaultTag {
  color: string;
  id: string;
  labels: Record<Language, string>;
}

const TAGS: DefaultTag[] = [
  { color: "#2ECC71", id: "want-talk", labels: { ja: "話したい", en: "Want to talk", ko: "말하고 싶어요" } },
  { color: "#3498DB", id: "want-listen", labels: { ja: "聞きたい", en: "Want to listen", ko: "듣고 싶어요" } },
  { color: "#95A5A6", id: "silent", labels: { ja: "無言", en: "Silent", ko: "무언" } },
  { color: "#1ABC9C", id: "developer", labels: { ja: "開発者", en: "Developer", ko: "개발자" } },
  { color: "#2980B9", id: "student", labels: { ja: "学生", en: "Student", ko: "학생" } },
  { color: "#F1C40F", id: "beginner", labels: { ja: "初心者", en: "Beginner", ko: "초보자" } },
  { color: "#9B59B6", id: "dont-know", labels: { ja: "なんもわからん", en: "No idea", ko: "하나도 몰라요" } },
  { color: "#8BC34A", id: "working", labels: { ja: "作業中", en: "Working", ko: "작업 중" } },
  { color: "#BF7B41", id: "away", labels: { ja: "離席中", en: "Away", ko: "자리 비움" } },
  { color: "#FF9800", id: "cat", labels: { ja: "ねこ", en: "Cat", ko: "고양이" } },
];

const toTags = (language: Language): Tag[] =>
  TAGS.map(({ color, id, labels }) => ({ color, id, label: labels[language] }));

/** 言語ごとの既定のタグ。id は共通なので、選んだタグは見る人それぞれの言語で出る */
export const DEFAULT_TAGS: Record<Language, Tag[]> = {
  ja: toTags("ja"),
  en: toTags("en"),
  ko: toTags("ko"),
};

interface Texts {
  title: string;
  /** 選択をすべて外すボタン */
  clear: string;
  /** clear を狙ったときの案内 */
  clearHint: string;
  /** 頭上のタグの表示を切り替えるボタン */
  hide: string;
  show: string;
  /** hide・show を狙ったときの案内 */
  hideHint: string;
  showHint: string;
}

export const TEXTS: Record<Language, Texts> = {
  ja: {
    title: "タグ選択",
    clear: "全削除",
    clearHint: "選択をクリア",
    hide: "非表示",
    show: "表示",
    hideHint: "タグを非表示",
    showHint: "タグを表示",
  },
  en: {
    title: "Choose tags",
    clear: "Clear all",
    clearHint: "Clear selection",
    hide: "Hide",
    show: "Show",
    hideHint: "Hide tags",
    showHint: "Show tags",
  },
  ko: {
    title: "태그 선택",
    clear: "모두 지우기",
    clearHint: "선택 지우기",
    hide: "숨기기",
    show: "표시",
    hideHint: "태그 숨기기",
    showHint: "태그 표시",
  },
};
