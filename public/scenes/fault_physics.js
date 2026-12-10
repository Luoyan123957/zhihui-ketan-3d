export function pendulumFaultParameters(lengthCm, faultType) {
  let effectiveLengthCm = lengthCm;
  if (faultType === 'shortened_knot') effectiveLengthCm -= 8;
  if (faultType === 'mixed_variables') effectiveLengthCm += lengthCm >= 27 ? -12 : 12;
  return {
    effectiveLengthCm,
    amplitude: 0.22,
    countPerHalfSwing: faultType === 'half_as_one' ? 1 : 0.5
  };
}

export function advancePendulumCounter(state, nextTurnTime) {
  while (nextTurnTime <= state.timerElapsed) {
    state.swingCount += state.countPerHalfSwing;
    nextTurnTime += state.periodSec / 2;
  }
  return nextTurnTime;
}

export function inclineSample(faultType, force, progress, distance, duration, mass) {
  if (faultType !== 'jerky_pull') return { progress, force };
  const pulse = 20 * Math.PI;
  const amplitude = 0.17;
  const phase = pulse * progress;
  return {
    progress: progress - amplitude * Math.sin(phase) / pulse,
    force: force + mass * distance / duration ** 2 * amplitude * pulse * Math.sin(phase),
    pullAngle: 28 + 8 * Math.sin(phase)
  };
}

export function gaugeIndication(force, faultType) {
  return force + (faultType === 'unzeroed_gauge' ? 0.8 : 0);
}

export function circuitSupply(batteries, faultType) {
  const reversed = batteries === 2 && faultType === 'reverse_battery';
  return { reversed, secondCellAngle: reversed ? Math.PI : 0, effectiveVoltage: reversed ? 0 : batteries * 1.5 };
}

export const OPTICS_FAULT_SETTINGS = {
  misaligned_card: { mode: 'straight', laserAngle: 0, offset: 0.24 },
  wrong_mirror_angle: { mode: 'reflect', laserAngle: 0, mirrorAngle: 27 },
  diffuse_paper: { mode: 'reflect', laserAngle: 0, mirrorAngle: 45 }
};

export function firstObstructedCard(cards, rayAtX, holeRadius, cardHalfWidth) {
  return cards.findIndex((card) => {
    const gap = Math.abs(rayAtX(card.position.x - 0.004).z - card.position.z);
    return gap > holeRadius && gap <= cardHalfWidth;
  });
}
