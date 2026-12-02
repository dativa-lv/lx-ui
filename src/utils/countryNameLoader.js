// Kept lazy so LxTextInput, which imports LxFlag statically, stays light; once loaded, names resolve synchronously
let formatCountryCode = null;

export const getLoadedCountryFormatter = () => formatCountryCode;

export async function loadCountryFormatter() {
  if (!formatCountryCode) ({ formatCountryCode } = await import('@/utils/format/country'));
  return formatCountryCode;
}
