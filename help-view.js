// L'Épique — mode d'emploi (bouton ℹ️ de l'en-tête).
const SECTIONS=[
 ['👋','L’Épique en bref',`<p>L’Épique rassemble les <b>résultats</b>, le <b>programme</b>, les <b>classements</b> et les <b>articles</b> de tes sportifs et équipes favoris. Aucune inscription : l’appli fonctionne dès l’ouverture du site.</p>`,true],
 ['👥','Profils sur cet appareil',`<p>Dans <b>Paramètres → Profils et favoris</b>, touche <b>+ Nouveau profil</b>, indique un prénom ou un pseudo, choisis tes favoris et touche <b>Enregistrer</b>. Touche ensuite le profil souhaité pour changer de sélection. Dans <b>Gérer mon profil</b>, tu peux modifier le nom ou supprimer le profil actif si un autre existe.</p>
  <p>Un navigateur peut conserver jusqu’à 10 profils. Chacun a sa sélection et ses articles lus. Les profils sont accessibles à tous sur ce navigateur et disparaissent si tu effaces ses données. Pour garder une copie de tes favoris, conserve un lien de partage.</p>`],
 ['🛡️','Mode anti-spoiler',`<p>Active le <b>Mode anti-spoiler</b> dans <b>Paramètres → Affichage et résultats</b>. Touche <b>Révéler</b> pour découvrir un seul article ou résultat. Les statistiques et les classements s’affichent aussi à la demande. Changer d’onglet ou recharger la page masque de nouveau le contenu. <b>À venir</b> reste visible et peut indiquer les qualifiés d’un tour précédent.</p>`],
 ['📅','Résultats',`<ul>
  <li><b>En cours et passés</b> : matchs en direct, compétitions en cours et résultats des 7 derniers jours. <b>À venir</b> : les six prochains mois, selon les calendriers publiés.</li>
  <li>Si tu suis plusieurs sports, choisis celui à afficher dans <b>Paramètres → Affichage et résultats</b>. Le filtre reste actif quand tu changes de période.</li>
  <li>La <b>Vue compacte des résultats</b> garde les scores et les horaires à l’écran. Ouvre la carte pour accéder aux statistiques et aux vidéos. Le choix reste enregistré pour ton profil.</li>
  <li>Dans les résultats récents, <b>Prochain match programmé</b> ouvre la prochaine rencontre à horaire précis.</li>
  <li>Pour une rencontre à venir avec un horaire précis, ouvre sa carte et touche <b>Ajouter au calendrier</b>. Importe le fichier dans ton agenda et vérifie le rappel de 15 minutes. Un changement d’horaire exige de modifier le rendez-vous.</li>
  <li>Cadre <span class="help-chip win">vert</span> = victoire (ou 1re place), <span class="help-chip loss">rouge</span> = défaite, <span class="help-chip draw">ambre</span> = match nul.</li>
  <li>Ouvre <b>Statistiques</b> pour voir les faits de jeu, les chiffres ou le classement d’une course. Le résumé vidéo se trouve en fin de carte quand il est disponible.</li>
  <li>Pour les frères Lebrun et Flavien Coton, ouvre un match pour voir les points par manche quand ils sont disponibles. La fiche du favori donne le bilan de saison en simple. Une rencontre de club ne garantit pas la participation du joueur.</li>
  <li>En bas de la liste, les favoris sans événement dans la période affichent leur prochaine échéance connue.</li>
  <li>Pendant un match en direct, le score se met à jour tout seul chaque minute.</li></ul>`],
 ['👤','Favoris',`<p>Choisis un favori pour voir ses résultats sur 12 mois, son programme sur 6 mois et ses statistiques. Touche <b>Ses articles</b> pour parcourir les titres de la semaine qui le citent, interviews comprises. <b>Tout le fil</b> rétablit la sélection habituelle.</p>`],
 ['🏆','Classements',`<p><b>Mes classements</b> regroupe les rangs disponibles pour ton profil. Touche une ligne pour retrouver ton favori dans le tableau complet. Pour certains joueurs, la fiche précise quand il s’agit du classement de leur équipe.</p>
  <p>Choisis un tableau de tennis, de tennis de table, de football ou de NBA dans le menu. Cherche un nom, même sans les accents. Touche <b>＋</b> à côté d’un nom du catalogue pour préparer l’ajout puis <b>Enregistrer</b> pour le confirmer. Les archives de tennis restent consultables à part, avec leur date.</p>`],
 ['📰','Articles',`<ul>
  <li>Les articles des sept derniers jours sont dépliés par défaut. Le texte et les médias se lisent directement dans le fil. Pour ouvrir les articles en plein écran, décoche <b>Déplier les articles dans le fil</b> dans <b>Paramètres → Articles et sources</b>.</li>
  <li>Quand plusieurs médias couvrent un sujet, touche <b>2 sources</b> ou plus pour afficher les autres titres. Chaque article garde son propre statut de lecture.</li>
  <li>Les titres, extraits et paragraphes anglais sont traduits en français sur ton appareil. Si le navigateur a besoin du modèle de traduction, il le télécharge automatiquement. Privilégie le Wi-Fi au premier usage. L’anglais reste visible si la traduction échoue.</li>
  <li>Le lecteur écarte les menus et encarts reconnus. Le bouton <b>Source</b> ouvre l’original, notamment pour vérifier les scores ou retrouver la suite du texte.</li>
  <li>Seuls les articles dont le texte a pu être extrait apparaissent dans le fil. Certains médias peuvent donc manquer.</li>
  <li>Dans <b>Paramètres → Articles et sources</b>, choisis les médias, les interviews et les avant-matchs. Tu peux aussi désactiver la découverte d’un titre supplémentaire par nouveau média dans les sports que tu suis.</li>
  <li>Si le relais ne fournit pas les photos et vidéos d’une publication X, le lecteur transmet son identifiant public à FxTwitter puis, si nécessaire, à VxTwitter. <b>Voir sur X</b> ouvre la publication originale.</li>
  <li><b>Glisse un article vers la gauche</b> pour le passer dans <b>Lus</b> et revenir au fil. Dans le fil déplié, tu peux aussi toucher la coche à la fin du texte. Dans <b>Lus</b>, la flèche remet une carte dans <b>À lire</b>.</li></ul>`],
 ['⭐','Choisir ses favoris',`<ul>
  <li>Dans <b>Paramètres → Profils et favoris</b>, cherche un club, un joueur ou une joueuse, une sélection nationale, puis « Ajouter ». Tu peux aussi parcourir un sport. Touche ✕ pour retirer un favori. Confirme avec « Enregistrer ». Jusqu’à 40 favoris par profil.</li>
  <li>Un nom absent du catalogue peut être ajouté librement : seuls les articles qui le citent seront affichés.</li>
  <li><b>Suivi complet</b> : programme vérifié à la main (les 20 favoris d’origine). <b>Suivi automatique</b> : résultats et calendrier lus seuls (ESPN, World Rugby). <b>Articles seulement</b> : pas de source de résultats.</li>
  <li>Ton brouillon reste disponible quand tu changes d’onglet dans l’appli. « Annuler » revient aux favoris enregistrés.</li></ul>`],
 ['🔗','Partager',`<p><b>Inviter sans mes favoris</b> partage uniquement l’adresse de L’Épique. La personne peut choisir ses favoris sur son téléphone.</p><p><b>Partager ma sélection</b> crée un lien avec tes favoris, y compris les noms ajoutés librement. Il ne contient ni ton pseudo ni ton historique. Si le navigateur a déjà une sélection, tu peux créer un nouveau profil ou modifier le profil actif. Chaque copie évolue indépendamment.</p>`],
 ['📲','Installer sur le téléphone',`<ul>
  <li><b>Android</b> (Chrome) : menu <b>⋮</b> → « Installer l’application » ou « Ajouter à l’écran d’accueil ».</li>
  <li><b>iPhone</b> (Safari) : bouton <b>Partager</b> → « Sur l’écran d’accueil ».</li>
  <li>L’icône (ballon et balle de tennis sur terre battue) apparaît alors avec les autres applis.</li></ul>`],
 ['🔄','Actualiser et mettre à jour',`<ul>
  <li><b>Paramètres → Application → Actualiser</b> recharge les résultats et les articles.</li>
  <li>Sans réseau, les dernières données reçues restent consultables.</li>
  <li>Une nouvelle version s’installe d’elle-même ; « Vérifier les mises à jour » dans Paramètres → Application la récupère tout de suite.</li></ul>`],
 ['🔎','Sources et limites',`<p>ESPN (football, NBA, tennis), World Rugby, CyclingDB, Eleven, Tennis2Table, ETTU, médias français et internationaux (dont FFL, Franceinfo, RFI Sports, HandNews, Rugbyrama, Tennis Majors, Foot Mercato, BeBasket, BBC Sport, Cyclingnews et SwimSwam) et YouTube pour les vidéos. Ces données ne sont pas officielles : en cas de doute, chaque carte renvoie vers sa source.</p>`]
];
export function renderHelp({esc=s=>s,version=''}={}){
 return '<section class="panel help-view"><div class="fav-editor-head"><h2>ℹ️ Comment utiliser L’Épique</h2>'
  +'<button type="button" class="button" data-help-close>Fermer</button></div>'
  +SECTIONS.map(([icon,title,body,open])=>'<details class="help-section"'+(open?' open':'')+'><summary><span aria-hidden="true">'+icon+'</span> '+esc(title)+'</summary><div class="help-body">'+body+'</div></details>').join('')
  +'<p class="sub help-version">L’Épique '+esc(version)+'</p></section>';
}
