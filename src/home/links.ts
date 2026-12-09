// Where the Home cards send people (from mbc-app's home page).
export const SOCIAL_LINKS = [
  { label: 'Facebook', icon: 'logo-facebook', url: 'https://www.facebook.com/mobaptist' },
  { label: 'X', icon: 'logo-x', url: 'https://x.com/mobaptists' },
  { label: 'Instagram', icon: 'logo-instagram', url: 'https://www.instagram.com/mobaptist' },
  { label: 'LinkedIn', icon: 'logo-linkedin', url: 'https://www.linkedin.com/company/missouri-baptist-convention' },
] as const;

export const RESOURCE_LINKS = [
  { text: 'mobaptist.org', icon: 'globe-outline', url: 'https://mobaptist.org/' },
  { text: 'info@mobaptist.org', icon: 'mail-outline', url: 'mailto:info@mobaptist.org' },
  { text: '(573) 636-0400', icon: 'call-outline', url: 'tel:5736360400' },
] as const;
