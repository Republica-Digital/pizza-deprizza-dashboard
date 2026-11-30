export const BRAND_DISPLAY_NAMES = {'pizza-deprizza':'Pizza Deprizza'}
export function displayBrandName(id,fallback){return BRAND_DISPLAY_NAMES[id] || fallback || 'Pizza Deprizza'}
