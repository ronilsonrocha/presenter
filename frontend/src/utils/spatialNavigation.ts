export type SpatialDirection = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown';

const DIRECTION_TOLERANCE_PX = 2;
const PERPENDICULAR_WEIGHT = 2;

function isCandidateInDirection(
  current: DOMRect,
  candidate: DOMRect,
  direction: SpatialDirection,
): boolean {
  switch (direction) {
    case 'ArrowRight':
      return candidate.left >= current.right - DIRECTION_TOLERANCE_PX;
    case 'ArrowLeft':
      return candidate.right <= current.left + DIRECTION_TOLERANCE_PX;
    case 'ArrowDown':
      return candidate.top >= current.bottom - DIRECTION_TOLERANCE_PX;
    case 'ArrowUp':
      return candidate.bottom <= current.top + DIRECTION_TOLERANCE_PX;
  }
}

function getAxisGap(current: DOMRect, candidate: DOMRect, direction: SpatialDirection): number {
  switch (direction) {
    case 'ArrowRight':
      return Math.max(0, candidate.left - current.right);
    case 'ArrowLeft':
      return Math.max(0, current.left - candidate.right);
    case 'ArrowDown':
      return Math.max(0, candidate.top - current.bottom);
    case 'ArrowUp':
      return Math.max(0, current.top - candidate.bottom);
  }
}

function hasPerpendicularOverlap(
  current: DOMRect,
  candidate: DOMRect,
  direction: SpatialDirection,
): boolean {
  if (direction === 'ArrowLeft' || direction === 'ArrowRight') {
    return Math.min(current.bottom, candidate.bottom) > Math.max(current.top, candidate.top);
  }
  return Math.min(current.right, candidate.right) > Math.max(current.left, candidate.left);
}

function getPerpendicularOffset(
  current: DOMRect,
  candidate: DOMRect,
  direction: SpatialDirection,
): number {
  if (direction === 'ArrowLeft' || direction === 'ArrowRight') {
    const currentCenter = current.top + current.height / 2;
    const candidateCenter = candidate.top + candidate.height / 2;
    return Math.abs(currentCenter - candidateCenter);
  }
  const currentCenter = current.left + current.width / 2;
  const candidateCenter = candidate.left + candidate.width / 2;
  return Math.abs(currentCenter - candidateCenter);
}

/**
 * Seleciona o próximo elemento focável em uma grade 2D com base na geometria visual ao vivo.
 * Prioriza candidatos alinhados no eixo perpendicular antes de usar distância ponderada.
 */
export function findSpatialCandidate(
  container: HTMLElement,
  currentElement: HTMLElement,
  direction: SpatialDirection,
): HTMLElement | null {
  const currentRect = currentElement.getBoundingClientRect();
  const rawCandidates = Array.from(container.querySelectorAll<HTMLElement>('[data-spatial-item]'));

  const validCandidates = rawCandidates.filter((element) => {
    if (element === currentElement) {
      return false;
    }
    if (typeof element.checkVisibility === 'function' && !element.checkVisibility()) {
      return false;
    }
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && isCandidateInDirection(currentRect, rect, direction);
  });

  if (validCandidates.length === 0) {
    return null;
  }

  const aligned = validCandidates.filter((element) =>
    hasPerpendicularOverlap(currentRect, element.getBoundingClientRect(), direction),
  );

  const pool = aligned.length > 0 ? aligned : validCandidates;

  let bestElement: HTMLElement | null = null;
  let bestPrimaryScore = Number.POSITIVE_INFINITY;
  let bestSecondaryScore = Number.POSITIVE_INFINITY;

  for (const element of pool) {
    const rect = element.getBoundingClientRect();
    const gap = getAxisGap(currentRect, rect, direction);
    const perpOffset = getPerpendicularOffset(currentRect, rect, direction);

    const primaryScore = aligned.length > 0 ? gap : gap + PERPENDICULAR_WEIGHT * perpOffset;
    const secondaryScore = perpOffset;

    if (
      primaryScore < bestPrimaryScore ||
      (primaryScore === bestPrimaryScore && secondaryScore < bestSecondaryScore)
    ) {
      bestPrimaryScore = primaryScore;
      bestSecondaryScore = secondaryScore;
      bestElement = element;
    }
  }

  return bestElement;
}
