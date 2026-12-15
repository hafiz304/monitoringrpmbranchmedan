import { AMRanking } from '../types';

export interface RankedAMItem extends AMRanking {
  computedRank: number;
  overallScore: number; // 0..1+ scale (same scale as brand_values / point)
  overallScorePercent: number; // overallScore * 100
  aboveTfCount: number;
  totalBrandsEvaluated: number;
  rankDelta?: number; // positive = moved up compared to Excel baseline order
}

/**
 * Resolve a single brand's achievement value for an AM record.
 */
export function getAmBrandValue(am: AMRanking, brand: string): number | null {
  if (am.brand_values && am.brand_values[brand] !== undefined) {
    return am.brand_values[brand];
  }
  const normalizedKey = brand.toLowerCase().replace(/[^a-z0-9]/g, '');
  const fallback = (am as Record<string, unknown>)[normalizedKey];
  return typeof fallback === 'number' ? fallback : null;
}

/**
 * Compute dynamic Area Manager (AM) ranking from actual performance scores.
 * - Uses existing brand_values scores (no new formula or weights).
 * - Sorts descending by computed overall score (average across evaluated brands).
 * - Tie-breaker: higher count of brands >= timeFactor, then alphabetical AM name.
 * - Uses standard competition ranking (1, 1, 3, ...) when scores & tie-breakers are identical.
 */
export function computeDynamicAmRanking(
  amList: AMRanking[],
  brands: string[],
  timeFactor: number,
  focusBrand?: string
): RankedAMItem[] {
  if (!amList || amList.length === 0) return [];

  const evaluatedBrands =
    focusBrand && brands.includes(focusBrand) ? [focusBrand] : brands;

  const scored = amList.map((am, originalIdx) => {
    const values = evaluatedBrands
      .map((b) => getAmBrandValue(am, b))
      .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));

    const overallScore =
      values.length > 0
        ? values.reduce((sum, v) => sum + v, 0) / values.length
        : 0;

    const aboveTfCount = evaluatedBrands.reduce((cnt, b) => {
      const val = getAmBrandValue(am, b);
      return val !== null && val >= timeFactor ? cnt + 1 : cnt;
    }, 0);

    const baselineRank =
      typeof am.rank === 'number' && am.rank > 0 ? am.rank : originalIdx + 1;

    return {
      ...am,
      overallScore,
      overallScorePercent: overallScore * 100,
      aboveTfCount,
      totalBrandsEvaluated: values.length,
      baselineRank,
      computedRank: 1,
      rankDelta: 0,
    };
  });

  // Sort descending by actual score, then by brands >= TF, then alphabetically
  scored.sort((a, b) => {
    const scoreDiff = b.overallScore - a.overallScore;
    if (Math.abs(scoreDiff) > 1e-9) return scoreDiff;
    if (b.aboveTfCount !== a.aboveTfCount) return b.aboveTfCount - a.aboveTfCount;
    return String(a.am).localeCompare(String(b.am));
  });

  // Assign competition ranking (1, 1, 3, ...)
  for (let i = 0; i < scored.length; i++) {
    if (
      i > 0 &&
      Math.abs(scored[i].overallScore - scored[i - 1].overallScore) <= 1e-9 &&
      scored[i].aboveTfCount === scored[i - 1].aboveTfCount
    ) {
      scored[i].computedRank = scored[i - 1].computedRank;
    } else {
      scored[i].computedRank = i + 1;
    }
    scored[i].rankDelta = scored[i].baselineRank - scored[i].computedRank;
  }

  return scored;
}
