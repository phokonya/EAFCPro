// Harare's permanent trophy record. EA's API has zero data on titles, playoff
// wins or season awards — this is genuine club history that only the club
// itself knows, so it lives here as plain data rather than being derived from
// any API. To add a trophy: append an entry below (or ask to have one added)
// and redeploy — no database or admin login needed for a club this size.
//
// category must be one of TROPHY_CATEGORIES' ids below.

export const TROPHY_CATEGORIES = [
  { id: "league", label: "League Championships", icon: "👑" },
  { id: "division", label: "Division Titles", icon: "🏆" },
  { id: "playoff", label: "Playoff Wins", icon: "🥇" },
  { id: "award", label: "Season Awards", icon: "🎖️" },
];

export const TROPHIES = [
  // {
  //   id: "uspz-div3-2025",
  //   category: "division",
  //   title: "Division 3 Champions",
  //   season: "Season 12, 2025",
  //   note: "Promoted unbeaten — 14 wins, 2 draws.",
  // },
];

export function groupTrophiesByCategory(trophies) {
  return TROPHY_CATEGORIES.map((category) => ({
    ...category,
    trophies: trophies
      .filter((t) => t.category === category.id)
      .sort((a, b) => String(b.season).localeCompare(String(a.season))),
  }));
}
