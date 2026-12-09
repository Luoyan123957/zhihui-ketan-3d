export function pendulumFaultParameters(lengthCm, faultType) {
  return {
    effectiveLengthCm: lengthCm - (faultType === 'shortened_knot' ? 8 : 0),
    amplitude: faultType === 'push_release' ? 0.62 : 0.22,
    periodScale: faultType === 'push_release' ? 1.12 : 1,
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
  const pulse = 8 * Math.PI;
  const amplitude = 0.32;
  const phase = pulse * progress;
  return {
    progress: progress - amplitude * Math.sin(phase) / pulse,
    force: force + mass * distance / duration ** 2 * amplitude * pulse * Math.sin(phase)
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
  wrong_mirror_angle: { mode: 'reflect', laserAngle: 0, mirrorAngle: 27 }
};

export function firstObstructedCard(cards, rayAtX, holeRadius, cardHalfWidth) {
  return cards.findIndex((card) => {
    const gap = Math.abs(rayAtX(card.position.x - 0.004).z - card.position.z);
    return gap > holeRadius && gap <= cardHalfWidth;
  });
}
