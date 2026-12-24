/* ==========================================================================
   Homelia — connexion à Supabase
   Ces deux valeurs proviennent de Project Settings → API.
   La clé « anon public » est conçue pour être exposée dans le navigateur :
   elle ne donne accès qu'à ce que les règles d'accès (RLS) autorisent.
   Ne jamais placer ici la clé « service_role ».
   ========================================================================== */
window.HOMELIA_SUPABASE = {
  url: "https://rtxydrwydvueaueydtvs.supabase.co",
  anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ0eHlkcnd5ZHZ1ZWF1ZXlkdHZzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkyNDk5ODYsImV4cCI6MjEwNDgyNTk4Nn0.bXNlfXuCqqCtPMUS_FIvxk-5EI4QQ4UzVUL0r2qMJHY"
};

/* Alerte e-mail à chaque demande de contact (facultatif).
   Coller ici la clé reçue de web3forms.com pour l'adresse qui doit être
   prévenue. Cette clé est faite pour être publique. Vide : aucune alerte. */
window.HOMELIA_ALERTE = { cle: "bceffba9-e20e-4f8d-b5f8-b1ed38a47821" };

/* Mesure d'audience (identifiants publics). Vide : rien n'est chargé.
   ga   : identifiant de mesure Google Analytics, « G-… » ;
   meta : numéro du pixel Facebook / Instagram (celui de l'ancien site Wix
          est 1977060783152483).
   Une fois posés, le bandeau demande l'accord du visiteur avant tout
   chargement (voir « cookies et mesure d'audience » dans site.js). */
window.HOMELIA_MESURE = { ga: "", meta: "" };
