/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Monograma geométrico personal "JGZ" (Juan Gerardo Zubillaga).
 * Vectorizado con cortes negativos limpios entre la J, la G y la Z,
 * adaptable vía `currentColor` para modo claro (#0F172A) y oscuro (#F8FAFC).
 */

import React from 'react';

interface JgzLogoProps {
  className?: string;
}

export const JgzLogo: React.FC<JgzLogoProps> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="-4 126 500 248"
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    className={`text-[#0F172A] dark:text-[#F8FAFC] shrink-0 ${className}`}
    aria-hidden="true"
  >
    {/* Trazo superior de la J separado por corte diagonal negativo */}
    <path d="M116 131.1 L116 188.7 C126 171.2 139.9 155.9 156.3 144 L156.3 131.1 Z" />

    {/* Curva inferior de la J entrelazada con el arco superior de la G */}
    <path d="M31 305.1 L-0.3 321 C-2.2 331 7 338 12.7 345 C19 351.1 26.2 356.2 34 360.2 C53.5 369.3 76.2 370.5 97 365.4 C134.6 355.6 160.7 317.6 157.7 279 C156.7 257.3 152.6 234.3 162.4 214 C170 197.8 183.2 184.6 199 176.3 C217.5 166.7 239.4 163.4 260 167.5 C269.6 169.1 278.6 172.9 287 177.8 C294.5 181.7 300.4 188.7 307 193.3 L335.9 171 C285.6 113.3 183.6 119.5 138 180.1 C126.5 195.1 119.4 213.3 117.4 232 C114.3 254.7 120.7 277.9 116 300.3 C111.9 318.6 94.4 331.8 76 332.5 C57 334 38.4 322.5 31 305.1 Z" />

    {/* Barra superior y diagonal de la Z continuando en el arco inferior de la G */}
    <path d="M305.3 131 C321.7 139.9 337.5 151 350 165.3 L428.5 165.6 L325 290.2 C307.9 313.6 281.1 329.8 252 331.6 C235.4 332.8 218.7 329.8 203.7 323 C197.4 320 191.5 316.3 186 312 C180.4 308.1 176.3 301.7 171 298.2 C169.3 312 164.1 324.9 157.4 337 C186.2 363.4 228.7 372.4 267 366.3 C301.5 359.8 333.5 340.9 355.3 313 L483.8 157 L484 131 Z" />

    {/* Barra interior horizontal y remate de la G */}
    <path d="M239.7 232 L239.7 266.4 L301.9 266.4 L302 294.5 C304.9 294 306.6 290.1 308.8 288 L338.8 252.1 C341.4 248.6 341.5 243 341.5 232 Z" />

    {/* Remate horizontal inferior derecho de la Z */}
    <path d="M358 331 C344.7 345.5 328.2 356.8 311 366 L491.5 366 L491.5 331 Z" />
  </svg>
);
