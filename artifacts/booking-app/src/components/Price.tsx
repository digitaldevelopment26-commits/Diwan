import { useCurrency } from "@/contexts/CurrencyContext";
import OmrSymbol from "@/components/OmrSymbol";

type PriceProps = {
  amount: number;
  className?: string;
  iconHeight?: number;
};

export default function Price({ amount, className, iconHeight = 14 }: PriceProps) {
  const { currency, formatPrice, formatPriceValue } = useCurrency();

  if (currency.code === "OMR") {
    return (
      <span
        className={["inline-flex items-center gap-1 align-middle", className].filter(Boolean).join(" ")}
        dir="ltr"
      >
        <OmrSymbol height={iconHeight} />
        <span>{formatPriceValue(amount)}</span>
      </span>
    );
  }

  return <span className={className}>{formatPrice(amount)}</span>;
}
