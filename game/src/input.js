// Sigilforge Duel — mouse and keyboard. Clicks are delegated from the app
// root (the renderer rebuilds the DOM on every state change, so no listener
// can live on a card itself). Keys 1–5 play the matching hand card, E or
// Space ends the turn, Enter confirms on the title and end screens.
export const ACTION_CONFIRM = 1;
export const ACTION_END_TURN = 2;

export function createInput(app, handlers) {
  app.addEventListener('click', (event) => {
    const actionEl = event.target.closest('[data-action]');
    if (actionEl) {
      handlers.onAction(actionEl.dataset.action);
      return;
    }
    const cardEl = event.target.closest('.hand .card[data-uid]');
    if (cardEl) handlers.onPlayCard(Number(cardEl.dataset.uid));
  });

  document.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.key >= '1' && event.key <= '9') {
      handlers.onPlayCardIndex(Number(event.key) - 1);
    } else if (event.key === 'e' || event.key === 'E' || event.key === ' ') {
      event.preventDefault();
      handlers.onAction('end-turn');
    } else if (event.key === 'Enter') {
      handlers.onAction('confirm');
    }
  });
}
