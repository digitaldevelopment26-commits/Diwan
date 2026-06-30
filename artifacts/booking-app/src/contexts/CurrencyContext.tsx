import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { useLang } from "@/contexts/LanguageContext";

export interface CurrencyInfo {
  code: string;
  symbol: string;
  symbolAr: string;
  rate: number;
  decimals: number;
  country: string;
  locale: string;
  localeAr: string;
}

// Base stored price unit is OMR.
// rate = how many of that currency per 1 OMR.
//
// Key facts:
//  OMR — Omani Rial: 1 OMR = 1000 baisa → 3 decimal places
//  SAR — Saudi Riyal: 1 OMR ≈ 9.742 SAR, 1 SAR = 100 halalas → 2 decimal places
//  AED — UAE Dirham:  1 OMR ≈ 9.541 AED → 2 decimal places
const CURRENCY_MAP: Record<string, CurrencyInfo> = {
  OM:      { code: "OMR", symbol: "OMR",  symbolAr: "ر.ع.",  rate: 1.000,  decimals: 3, country: "OM",      locale: "en-OM", localeAr: "ar-OM" },
  SA:      { code: "SAR", symbol: "SAR",  symbolAr: "ر.س.",  rate: 9.742,  decimals: 2, country: "SA",      locale: "en-SA", localeAr: "ar-SA" },
  AE:      { code: "AED", symbol: "AED",  symbolAr: "د.إ",   rate: 9.541,  decimals: 2, country: "AE",      locale: "en-AE", localeAr: "ar-AE" },
  KW:      { code: "KWD", symbol: "KWD",  symbolAr: "د.ك",   rate: 0.795,  decimals: 3, country: "KW",      locale: "en-KW", localeAr: "ar-KW" },
  BH:      { code: "BHD", symbol: "BHD",  symbolAr: "د.ب",   rate: 0.978,  decimals: 3, country: "BH",      locale: "en-BH", localeAr: "ar-BH" },
  QA:      { code: "QAR", symbol: "QAR",  symbolAr: "ر.ق",   rate: 9.450,  decimals: 2, country: "QA",      locale: "en-QA", localeAr: "ar-QA" },
  GB:      { code: "GBP", symbol: "£",    symbolAr: "£",     rate: 2.048,  decimals: 2, country: "GB",      locale: "en-GB", localeAr: "en-GB" },
  EU:      { code: "EUR", symbol: "€",    symbolAr: "€",     rate: 2.394,  decimals: 2, country: "EU",      locale: "en-EU", localeAr: "en-EU" },
  DEFAULT: { code: "USD", symbol: "$",    symbolAr: "$",     rate: 2.597,  decimals: 2, country: "DEFAULT", locale: "en-US", localeAr: "en-US" },
};

const EU_COUNTRIES = ["AT","BE","CY","EE","FI","FR","DE","GR","IE","IT","LV","LT","LU","MT","NL","PT","SK","SI","ES"];

function getCurrencyForCountry(countryCode: string): CurrencyInfo {
  if (CURRENCY_MAP[countryCode]) return CURRENCY_MAP[countryCode];
  if (EU_COUNTRIES.includes(countryCode)) return CURRENCY_MAP.EU;
  return CURRENCY_MAP.DEFAULT;
}

// Arabic-script currencies — symbol goes after the number in RTL layout
const ARABIC_SCRIPT_CODES = ["OMR", "SAR", "AED", "KWD", "BHD", "QAR"];

interface CurrencyContextType {
  currency: CurrencyInfo;
  formatPriceValue: (omrAmount: number) => string;
  formatPrice: (omrAmount: number) => string;
  isLoading: boolean;
}

function formatConvertedAmount(omrAmount: number, currency: CurrencyInfo): string {
  const converted = omrAmount * currency.rate;
  return converted.toLocaleString(currency.locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: currency.decimals,
  });
}

const CurrencyContext = createContext<CurrencyContextType>({
  currency: CURRENCY_MAP.OM,
  formatPriceValue: (n) => formatConvertedAmount(n, CURRENCY_MAP.OM),
  formatPrice: (n) => formatConvertedAmount(n, CURRENCY_MAP.OM),
  isLoading: true,
});

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const { lang } = useLang();
  const [currency, setCurrency] = useState<CurrencyInfo>(CURRENCY_MAP.OM);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const cached = sessionStorage.getItem("diwan_country");
    if (cached) {
      setCurrency(getCurrencyForCountry(cached));
      setIsLoading(false);
      return;
    }

    // Quick local hint from browser language
    const langCountry = navigator.language?.split("-")[1]?.toUpperCase();
    if (langCountry && CURRENCY_MAP[langCountry]) {
      setCurrency(getCurrencyForCountry(langCountry));
    }

    // Accurate IP-based country
    fetch("https://ipapi.co/json/", { signal: AbortSignal.timeout(4000) })
      .then((r) => r.json())
      .then((data) => {
        const code = data?.country_code || "DEFAULT";
        sessionStorage.setItem("diwan_country", code);
        setCurrency(getCurrencyForCountry(code));
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const formatPriceValue = (omrAmount: number): string =>
    formatConvertedAmount(omrAmount, currency);

  const formatPrice = (omrAmount: number): string => {
    const formatted = formatPriceValue(omrAmount);
    const isArabic = lang === "ar";
    const symbol = isArabic ? currency.symbolAr : currency.symbol;
    const isArabicScript = ARABIC_SCRIPT_CODES.includes(currency.code);

    // OMR uses the official rial logo in UI via <Price /> — return number only here.
    if (currency.code === "OMR") {
      return formatted;
    }

    if (isArabicScript) {
      return `${formatted}\u00A0${symbol}`;
    }

    return `${symbol}${formatted}`;
  };

  return (
    <CurrencyContext.Provider value={{ currency, formatPriceValue, formatPrice, isLoading }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
