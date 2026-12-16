renderPosButtons();
renderLposAll();
evaluateMissions();
if (!state.tourDone) {
  setTimeout(() => startGuidedTour(0), 250);
}
