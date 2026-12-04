import React, { useEffect, useState } from "react";
import { Product } from "../data/catalog";

interface ProductVisualProps {
  product: Product;
  colorHex?: string;
  className?: string;
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  product,
  colorHex,
  className = "",
}) => {
  const [imgError, setImgError] = useState(false);
  const swatchHex = colorHex || product.variants[0]?.colorHex || "#292929";

  useEffect(() => {
    setImgError(false);
  }, [product.image]);

  if (product.image && !imgError) {
    return (
      <img
        src={product.image}
        alt={product.name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  // Bespoke architectural garment silhouette / fabric swatch plate for secondary catalog items
  const silhouetteType = (() => {
    if (product.categorySlug === "footwear") return "shoe";
    if (product.categorySlug === "accessories") return "bag";
    if (product.name.toLowerCase().includes("trouser") || product.name.toLowerCase().includes("denim") || product.name.toLowerCase().includes("cargo")) return "trouser";
    if (product.name.toLowerCase().includes("dress") || product.name.toLowerCase().includes("skirt")) return "dress";
    if (product.categorySlug === "outerwear" || product.name.toLowerCase().includes("shirt") || product.name.toLowerCase().includes("jacket") || product.name.toLowerCase().includes("overshirt")) return "shirt";
    return "tee";
  })();

  return (
    <div
      className={`w-full h-full flex flex-col justify-between p-5 bg-[#EFECE4] select-none ${className}`}
    >
      <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-[#777777]">
        <span>{product.brandName}</span>
        <span>{product.fabricNote}</span>
      </div>

      <div className="flex-1 flex items-center justify-center py-4">
        <svg viewBox="0 0 180 200" className="w-36 h-40 drop-shadow-sm" aria-hidden="true">
          {silhouetteType === "tee" && (
            <path
              d="M52 28 L72 22 C78 32 102 32 108 22 L128 28 L156 58 L138 78 L124 66 L124 172 L56 172 L56 66 L42 78 L24 58 Z"
              fill={swatchHex}
              stroke="#171717"
              strokeOpacity="0.22"
              strokeWidth="1.5"
            />
          )}
          {silhouetteType === "shirt" && (
            <g>
              <path
                d="M58 26 L75 20 L90 38 L105 20 L122 26 L154 52 L144 138 L126 138 L126 68 L126 174 L54 174 L54 68 L54 138 L36 138 L26 52 Z"
                fill={swatchHex}
                stroke="#171717"
                strokeOpacity="0.24"
                strokeWidth="1.5"
              />
              <line x1="90" y1="38" x2="90" y2="174" stroke="#F7F5F0" strokeOpacity="0.45" strokeWidth="1.2" />
            </g>
          )}
          {silhouetteType === "trouser" && (
            <path
              d="M52 24 L128 24 L136 176 L102 176 L90 86 L78 176 L44 176 Z"
              fill={swatchHex}
              stroke="#171717"
              strokeOpacity="0.22"
              strokeWidth="1.5"
            />
          )}
          {silhouetteType === "dress" && (
            <path
              d="M68 24 L74 52 L106 52 L112 24 M64 52 L116 52 L138 174 L42 174 Z"
              fill={swatchHex}
              stroke="#171717"
              strokeOpacity="0.22"
              strokeWidth="1.5"
            />
          )}
          {silhouetteType === "shoe" && (
            <path
              d="M36 128 L46 84 L74 88 L98 112 L144 120 C152 122 154 134 146 138 L34 138 Z"
              fill={swatchHex}
              stroke="#171717"
              strokeOpacity="0.24"
              strokeWidth="1.5"
            />
          )}
          {silhouetteType === "bag" && (
            <g>
              <path d="M62 66 C62 34 118 34 118 66" fill="none" stroke="#171717" strokeOpacity="0.45" strokeWidth="2.5" />
              <rect x="44" y="66" width="92" height="96" fill={swatchHex} stroke="#171717" strokeOpacity="0.24" strokeWidth="1.5" />
              <line x1="44" y1="106" x2="136" y2="106" stroke="#F7F5F0" strokeOpacity="0.35" strokeWidth="1.2" />
            </g>
          )}
        </svg>
      </div>

      <div className="flex items-center justify-between border-t border-[#D8CBB8] pt-2.5 text-[11px] text-[#555555]">
        <span>{product.categoryName}</span>
        <span className="tabular-nums">{product.variants.length} Variants</span>
      </div>
    </div>
  );
};
