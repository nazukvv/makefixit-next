export const SITE = {
  name: 'MakeFixIt',
  /** Компактная форма для мест, где полное имя не помещается */
  shortName: 'MFIT',
  url: process.env.NEXT_PUBLIC_SITE_URL || 'https://makefixit.cz',
  phone: '+420 720 512 085',
  phoneHref: 'tel:+420720512085',
  email: 'nazukvv@gmail.com',
  /** Чешский регистрационный номер ОСВЧ — юридический реквизит в подвале */
  ico: '30014174',
  telegram: 'whxuu',
  telegramUrl: 'https://t.me/whxuu',
  whatsappUrl: 'https://wa.me/420720512085',
  city: 'Praha',
  country: 'CZ',
} as const;

/** Цена в удобочитаемом виде: 12000 → «12 000» */
export const formatPrice = (value: number) => value.toLocaleString('cs-CZ').replace(/ /g, ' ');
