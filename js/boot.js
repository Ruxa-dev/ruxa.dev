// Runs before the page is drawn: marks that script is available, so styles that depend on it
// (the collapsed menu on small screens) apply only when script can undo them.
document.documentElement.classList.add('js');
