export type Locale = 'en' | 'zh';

export type Item = {
  id: string;
  name: string;
  nameZh: string | null;
  hue: number;
  img: string;
};

export function displayName(item: Item, locale: Locale): string {
  if (locale === 'zh' && item.nameZh && item.nameZh.trim()) return item.nameZh;
  return item.name;
}

export const STRINGS = {
  navLists:        { en: 'Shopping lists',   zh: '购物清单' },
  navCatalogue:    { en: 'The catalogue',    zh: '食材库' },
  navListsShort:   { en: 'Lists',            zh: '清单' },
  navCatShort:     { en: 'Catalogue',        zh: '食材' },
  sidebarFootnote: {
    en: 'Lists are composed from the catalogue. Mark a whole list complete to clear it.',
    zh: '清单从食材库中组合而成。整张清单完成后即可清除。',
  },
  catEyebrow:      { en: 'The Catalogue',    zh: '食材库' },
  catHeadingA:     { en: 'Every item,',      zh: '每一样食材，' },
  catHeadingB:     { en: 'kept on hand.',    zh: '随手可取。' },
  catSubtitle:     { en: 'items · the building blocks for any list.', zh: '件食材 · 一切清单的基石。' },
  newItem:         { en: 'New item',         zh: '新增食材' },
  searchCat:       { en: 'Search the catalogue…', zh: '搜索食材库…' },
  noMatches:       { en: 'No matches. Try a different word.', zh: '没有匹配。换个词试试。' },
  qtyShort:        { en: 'Qty',              zh: '数量' },
  newEntry:        { en: 'New entry',        zh: '新条目' },
  editing:         { en: 'Editing',          zh: '编辑中' },
  addToCat:        { en: 'Add to the catalogue', zh: '添加到食材库' },
  backToCat:       { en: 'Back to catalogue', zh: '返回食材库' },
  replacePhoto:    { en: 'Replace photo',    zh: '更换图片' },
  uploadPhoto:     { en: 'Upload photo',     zh: '上传图片' },
  removePhoto:     { en: 'Remove photo',     zh: '移除图片' },
  fieldName:       { en: 'Name',             zh: '名称' },
  fieldNameZh:     { en: 'Mandarin name',    zh: '中文名' },
  namePlaceholder: { en: 'e.g. Hass Avocado', zh: '例如：Hass 牛油果' },
  nameZhPlaceholder: { en: 'e.g. 牛油果',    zh: '例如：牛油果' },
  saveAdd:         { en: 'Add to catalogue', zh: '加入食材库' },
  saveChanges:     { en: 'Save changes',     zh: '保存修改' },
  cancel:          { en: 'Cancel',           zh: '取消' },
  remove:          { en: 'Remove',           zh: '删除' },
  listsEyebrow:    { en: 'The Lists',        zh: '清单' },
  allCaughtUp:     { en: 'All caught up.',   zh: '都已搞定。' },
  listsToShopOne:  { en: 'list to shop.',    zh: '张清单待采购。' },
  listsToShopMany: { en: 'lists to shop.',   zh: '张清单待采购。' },
  newList:         { en: 'New list',         zh: '新建清单' },
  noListsTitle:    { en: 'Nothing on the docket.', zh: '当前没有清单。' },
  noListsSub:      { en: 'When the next text arrives, compose a list.', zh: '收到下次消息时，组成一张清单。' },
  itemsCount:      { en: 'items',            zh: '件' },
  markListComplete:{ en: 'Mark this list complete', zh: '将此清单标记为完成' },
  backToLists:     { en: 'Back to lists',    zh: '返回清单' },
  composingNew:    { en: 'Composing a new list', zh: '撰写新清单' },
  editingList:     { en: 'Editing list',     zh: '编辑清单' },
  fieldStore:      { en: 'Store',            zh: '商店' },
  fieldDate:       { en: 'Date',             zh: '日期' },
  pickFromCat:     { en: 'Pick from the catalogue…', zh: '从食材库中挑选…' },
  onTheList:       { en: 'On the list',      zh: '清单内容' },
  itemSingular:    { en: 'item',             zh: '件' },
  itemPlural:      { en: 'items',            zh: '件' },
  tickToBegin:     { en: 'Tick items on the left to begin.', zh: '勾选左侧条目即可开始。' },
  pickedSuffix:    { en: 'picked',           zh: '已选' },
  markComplete:    { en: 'Mark complete',    zh: '标记完成' },
  saveList:        { en: 'Save list',        zh: '保存清单' },
  save:            { en: 'Save',             zh: '保存' },
} as const;

export type StringKey = keyof typeof STRINGS;
export function t(key: StringKey, locale: Locale): string {
  return STRINGS[key][locale];
}

export type GroupItem = { itemId: string; qty: number };

export type Group = {
  id: string;
  store: string;
  date: string;
  items: GroupItem[];
  completed: boolean;
};

export const STORES = ['Freshco', 'T&T'] as const;

export function placeholderImg(label: string, hueA = 38, hueB = 30, light = 88): string {
  const a = `oklch(${light}% .04 ${hueA})`;
  const b = `oklch(${light - 4}% .04 ${hueB})`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <defs>
      <pattern id="p" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="14" height="14" fill="${a}"/>
        <rect width="7" height="14" fill="${b}"/>
      </pattern>
    </defs>
    <rect width="200" height="200" fill="url(#p)"/>
    <rect x="0.5" y="0.5" width="199" height="199" fill="none" stroke="rgba(0,0,0,.08)"/>
    <text x="100" y="105" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="13" fill="rgba(40,30,20,.55)" letter-spacing=".5">${label}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const CATALOGUE_SEED: Omit<Item, 'img' | 'nameZh'>[] = [
  { id: 'i01', name: 'Hass Avocado',            hue: 130 },
  { id: 'i02', name: 'Roma Tomato',             hue: 20  },
  { id: 'i03', name: 'Bunched Cilantro',        hue: 145 },
  { id: 'i04', name: 'Yellow Onion',            hue: 75  },
  { id: 'i05', name: 'Russet Potato',           hue: 60  },
  { id: 'i06', name: 'Lemon',                   hue: 95  },
  { id: 'i07', name: 'Baby Spinach',            hue: 145 },
  { id: 'i08', name: 'Garlic',                  hue: 70  },
  { id: 'i09', name: 'Whole Milk',              hue: 80  },
  { id: 'i10', name: 'Salted Butter',           hue: 70  },
  { id: 'i11', name: 'Greek Yogurt, Plain',     hue: 80  },
  { id: 'i12', name: 'Sharp Cheddar Block',     hue: 50  },
  { id: 'i13', name: 'Large Brown Eggs',        hue: 50  },
  { id: 'i14', name: 'Sourdough Loaf',          hue: 45  },
  { id: 'i15', name: 'Corn Tortillas',          hue: 55  },
  { id: 'i16', name: 'English Muffins',         hue: 40  },
  { id: 'i17', name: 'Boneless Chicken Thigh',  hue: 25  },
  { id: 'i18', name: 'Wild Salmon Fillet',      hue: 25  },
  { id: 'i19', name: 'Ground Beef, 85/15',      hue: 20  },
  { id: 'i20', name: 'Olive Oil, Extra Virgin', hue: 90  },
  { id: 'i21', name: 'Kosher Salt',             hue: 60  },
  { id: 'i22', name: 'Black Peppercorns',       hue: 30  },
  { id: 'i23', name: 'Basmati Rice',            hue: 50  },
  { id: 'i24', name: 'Black Beans, Canned',     hue: 35  },
  { id: 'i25', name: 'Pasta, Rigatoni',         hue: 55  },
  { id: 'i26', name: 'Sparkling Water',         hue: 200 },
  { id: 'i27', name: 'Cold Brew Concentrate',   hue: 30  },
  { id: 'i28', name: 'Oat Milk',                hue: 75  },
];

export const CATALOGUE: Item[] = CATALOGUE_SEED.map((it) => ({
  ...it,
  nameZh: null,
  img: placeholderImg(it.name.toUpperCase(), it.hue, it.hue - 10),
}));

export const GROUPS_SEED: Group[] = [
  { id: 'g01', store: 'Freshco', date: '2026-04-22', items: ['i01','i02','i03','i04','i06','i17','i20','i25'].map((id) => ({ itemId: id, qty: 1 })), completed: false },
  { id: 'g02', store: 'T&T',     date: '2026-04-23', items: ['i09','i10','i13','i14','i28','i26'].map((id) => ({ itemId: id, qty: 1 })),            completed: false },
  { id: 'g03', store: 'Freshco', date: '2026-04-15', items: ['i05','i07','i08','i18','i21','i23'].map((id) => ({ itemId: id, qty: 1 })),            completed: true  },
];

export function fmtGroupDateLong(group: Group, locale: Locale = 'en'): string {
  const d = new Date(group.date + 'T12:00:00');
  const tag = locale === 'zh' ? 'zh-CN' : 'en-US';
  return d.toLocaleString(tag, { weekday: 'long', month: 'long', day: 'numeric' });
}

export function fmtGroupDateShort(dateStr: string, locale: Locale = 'en'): string {
  const d = new Date(dateStr + 'T12:00:00');
  const tag = locale === 'zh' ? 'zh-CN' : 'en-US';
  return d.toLocaleString(tag, { month: 'short', day: 'numeric' });
}
