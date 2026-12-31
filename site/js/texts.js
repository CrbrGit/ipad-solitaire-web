// The texts that all games of this family share, and the functions around them. Those of this game are in words.js. The English one is the key.
import * as words from "./words.js";

const fr = {
  "%lld games in progress, %lld results": "%lld parties en cours, %lld résultats",
  "A backup holds your games in progress, your results and your settings.": "Une sauvegarde contient vos parties en cours, vos résultats et vos réglages.",
  "A new version is ready.": "Une nouvelle version est prête.",
  "Add this backup to what is on this device?": "Ajouter cette sauvegarde à ce qui se trouve sur cet appareil ?",
  "Animations": "Animations",
  "Back": "Retour",
  "Background": "Fond",
  "Backup": "Sauvegarde",
  "Beautifully done!": "Magnifique !",
  "Bravo!": "Bravo !",
  "Brilliant!": "Brillant !",
  "Cancel": "Annuler",
  "Check that this iPad has free storage.": "Vérifiez qu'il reste de l'espace libre sur cet iPad.",
  "Close": "Fermer",
  "Congratulations!": "Félicitations !",
  "Continue": "Continuer",
  "Create Backup": "Créer une sauvegarde",
  "Done": "OK",
  "Felt": "Tapis vert",
  "Finished": "Terminé",
  "Game": "Jeu",
  "Give up this game?": "Abandonner cette partie ?",
  "Hint": "Indice",
  "Linen": "Lin",
  "Magnificent!": "Splendide !",
  "Milestones": "Étapes",
  "Mist": "Brume",
  "Navy": "Bleu nuit",
  "New Game": "Nouvelle partie",
  "No ads, no purchases, no tracking. The app only connects to its own server, to load and update itself; your games stay on this device.": "Pas de publicité, pas d'achats, pas de suivi. L'app ne se connecte qu'à son propre serveur, pour se charger et se mettre à jour ; vos parties restent sur cet appareil.",
  "No results yet": "Pas encore de résultats",
  "Not reached yet": "Pas encore atteint",
  "OK": "OK",
  "Oak": "Chêne",
  "Offline": "Hors ligne",
  "Offline use is not available here (it needs https)": "L'utilisation hors ligne n'est pas possible ici (il faut https)",
  "Options": "Options",
  "Play": "Jouer",
  "Reached": "Atteint",
  "Ready to play without internet": "Prêt à jouer sans internet",
  "Restart": "Redémarrer",
  "Restore": "Restaurer",
  "Restore Backup": "Restaurer une sauvegarde",
  "Results": "Résultats",
  "Sage": "Sauge",
  "Save Backup": "Enregistrer la sauvegarde",
  "Saving the app for offline use…": "Enregistrement de l'app pour jouer hors ligne…",
  "Settings": "Réglages",
  "Show Timer": "Afficher le chronomètre",
  "Slate": "Ardoise",
  "Sounds": "Sons",
  "Start This Game Over": "Recommencer cette partie",
  "The backup is ready.": "La sauvegarde est prête.",
  "The backup was restored.": "La sauvegarde a été restaurée.",
  "This file is not a usable backup": "Ce fichier n'est pas une sauvegarde utilisable",
  "Time": "Temps",
  "Time spent": "Temps passé",
  "To install: Share button, then “Add to Home Screen”.": "Pour installer : bouton Partager, puis « Sur l'écran d'accueil ».",
  "Undo": "Annuler le coup",
  "Version %@": "Version %@",
  "What a game!": "Quelle partie !",
  "You did it!": "Vous avez réussi !",
  "Your data could not be read": "Vos données n'ont pas pu être lues",
  "Your progress could not be saved": "Votre partie n'a pas pu être enregistrée",
  "Your results will appear here.": "Vos résultats apparaîtront ici.",
  ...words.fr,
};
/** The English texts are the keys; here only those that need a singular. */
const texts = { en: words.en, fr };

// The first language of the device that we have, otherwise English.
export const language = (navigator.languages ?? [navigator.language]).map((l) => l.slice(0, 2)).find((l) => texts[l]) ?? "en";
const plural = new Intl.PluralRules(language);

/** Translates a text and fills its placeholders in order. */
export function t(key, ...values) {
  let text = texts[language][key] ?? key, i = 0;
  if (typeof text === "object") text = text[plural.select(values[0])] ?? text.other;
  return text.replace(/%(?:lld|@)/g, () => { const v = values[i++]; return typeof v === "number" ? v.toLocaleString(language) : v; });
}
/** Marks a text that is translated later. */
export const k = (key) => key;

/** 4:05 or 1:02:03. */
export function clock(seconds) {
  const s = Math.floor(seconds), two = (n) => String(n).padStart(2, "0");
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}
/** 12 min or 3 h 5 min. */
export const duration = (seconds) => { const m = Math.floor(seconds / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };
export const percent = (part) => (Math.floor(part * 100) / 100).toLocaleString(language, { style: "percent" });
export const date = (time, options) => new Intl.DateTimeFormat(language, options).format(time);
