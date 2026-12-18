export interface SeriesItem {
  tag: string;
  title: string;
  group: 'interview' | 'report' | 'serial' | 'corner';
}

// 本家 _data/series.yml と対応するシリーズ一覧
export const SERIES_LIST: SeriesItem[] = [
  { tag: 'regionalRubyKaigi', title: 'RegionalRubyKaigi レポート', group: 'report' },
  { tag: 'RailsGirlsReport', title: 'Rails Girls レポート', group: 'report' },
  { tag: 'Hotlinks', title: 'Rubyist Hotlinks', group: 'interview' },
  { tag: 'GuestTalk', title: '他言語からの訪問', group: 'interview' },
  { tag: 'ForeWord', title: '巻頭言', group: 'corner' },
  { tag: 'EditorsNote', title: '編集後記', group: 'corner' },
  { tag: 'RubyNews', title: 'Ruby News', group: 'corner' },
  { tag: 'RubyEventCheck', title: 'Ruby Event Check', group: 'corner' },
  { tag: 'Present', title: '読者プレゼント', group: 'corner' },
  { tag: 'CodeReview', title: 'あなたの Ruby コードを添削します', group: 'serial' },
  { tag: 'RLR', title: 'Ruby Library Report', group: 'serial' },
  { tag: 'BundledLibraries', title: '標準添付ライブラリ紹介', group: 'serial' },
  { tag: 'YarvManiacs', title: 'YARV Maniacs', group: 'serial' },
  { tag: 'Legwork', title: 'Rubyist のための他言語探訪', group: 'serial' },
  { tag: 'FirstProgramming', title: 'Ruby ではじめるプログラミング', group: 'serial' },
  { tag: 'RubiMaGolf', title: 'るびまゴルフ', group: 'serial' },
];

export const SERIES_MAP = new Map(SERIES_LIST.map((s) => [s.tag, s]));
