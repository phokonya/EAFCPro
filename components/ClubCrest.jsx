"use client";

import { useState } from "react";
import { getCrestUrl } from "../lib/eaApi";

const HARARE_CLUB_ID = 6493883;

function HarareBadge({ size, className, clubName }) {
  return (
    <img
      src="/harare-badge.png"
      alt={clubName || "Harare FC"}
      className={`shrink-0 object-contain ${className}`}
      style={{ width: size, height: size }}
      draggable={false}
    />
  );
}

export default function ClubCrest({ clubId, clubName, size = 48, className = "" }) {
  const [failed, setFailed] = useState(false);

  // Always use the local badge for Harare
  if (Number(clubId) === HARARE_CLUB_ID) {
    return <HarareBadge size={size} className={className} clubName={clubName} />;
  }

  const initial = clubName?.charAt(0)?.toUpperCase() || "?";
  const px      = size <= 64 ? 64 : size <= 128 ? 128 : 256;

  if (failed || !clubId) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-full bg-club-red text-white ring-1 ring-club-red/40 font-bold select-none ${className}`}
        style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
        aria-label={clubName}
      >
        {initial}
      </span>
    );
  }

  return (
    <img
      src={getCrestUrl(clubId, px)}
      alt={clubName ? `${clubName} crest` : "Club crest"}
      width={size}
      height={size}
      onError={() => setFailed(true)}
      className={`shrink-0 object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
