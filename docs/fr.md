# ReCollect Waste

Beaucoup de villes du Canada et des États-Unis (et quelques-unes en Australie
et au Royaume-Uni) publient leur calendrier de collecte des ordures, du
recyclage et du bac vert via **ReCollect** : le « calendrier de collecte » ou
l'assistant « tri des déchets » de leur site, l'application de la ville. Cette
intégration lit ce calendrier pour votre adresse et l'amène dans Gladys : le
prochain jour de collecte, les jours restants, les déchets collectés, un rappel
la veille au soir et un widget de tableau de bord.

Testée contre la vraie API ReCollect (Vancouver, Ottawa) ; développée hors des
zones desservies : vos retours sont les bienvenus.

## Ce que vous obtenez

- Un **appareil de collecte** avec trois fonctionnalités : le prochain jour de
  collecte, les jours restants avant elle (0 = aujourd'hui) et les déchets
  collectés ce jour-là (« Déchets, Bac vert »).
- Un **déclencheur de scène** « Collecte des déchets demain », lancé une fois
  la veille de chaque collecte à l'heure choisie : le moment de sortir les bacs.
- Une **action de scène** « Prochaine collecte des déchets » : la prochaine
  collecte en une phrase prête à envoyer ou à dire, avec sa date, ses déchets et
  les jours restants.
- Un **widget de tableau de bord** avec les prochains jours de collecte,
  aujourd'hui et demain en évidence.

## Prérequis

- Gladys Assistant 5.3.0 ou plus récent.
- Une ville qui publie son calendrier via ReCollect. Si le calendrier de
  collecte du site de votre ville affiche « ReCollect » en bas de page, ou si
  son adresse contient `recollect`, c'est le cas.
- Ni compte ni clé d'API : le calendrier est public.

## Installation

Dans Gladys, ouvrez **Intégrations → Installer depuis GitHub** et saisissez
`https://github.com/guim31/gladys-recollect`. À la demande, autorisez l'accès à
la position de votre maison : elle ne sert que si vous n'indiquez pas
d'adresse.

## Configuration

### Réglages

- **Zone ReCollect** : en général le nom de votre ville tel que ReCollect le
  connaît, par exemple `Vancouver` ou `Ottawa`. Obligatoire, sauf si les deux
  identifiants ci-dessous sont remplis : l'adresse se cherche dans cette zone.
- **Adresse** : le numéro et le nom de la rue. Laissez-la vide pour utiliser la
  position de votre maison dans Gladys (Paramètres → Maisons).
- **Identifiant de lieu** et **identifiant de service** (facultatifs) :
  seulement si la zone ou l'adresse n'est pas trouvée. Les deux figurent dans
  l'adresse du calendrier de votre ville (`…/places/<lieu>/services/<service>/…`) ;
  l'action **Trouver mon lieu** les donne aussi. Quand les deux sont remplis,
  ils priment sur la zone et l'adresse.
- **Langue des textes** : noms des fonctionnalités, dates et phrases des
  scènes. ReCollect traduit les noms des déchets en français et en espagnol
  quand la ville le permet ; en allemand, ils restent en anglais.
- **Intervalle de rafraîchissement (heures)** : fréquence de lecture du
  calendrier, 6 heures par défaut.
- **Heure du rappel (la veille)** : l'heure, la veille d'une collecte, à
  laquelle se déclenche « Collecte des déchets demain » (19 heures par défaut).

### Trouver votre zone et votre lieu

L'action **Trouver mon lieu** liste les adresses d'une zone qui correspondent à
ce que vous tapez, avec leurs identifiants de lieu et de service. Laissez ses
champs vides pour chercher la zone et l'adresse de la configuration. Recopiez
votre adresse telle qu'elle est listée dans le champ Adresse, ou ses deux
identifiants dans les champs facultatifs, puis enregistrez.

### Vérifier

L'action **Tester la configuration** lit le calendrier tout de suite et indique
le lieu trouvé, ses identifiants et les cinq prochaines collectes. Tout
problème (zone inconnue, adresse introuvable, lieu hors de la zone desservie,
ReCollect injoignable) s'affiche en rouge, et aussi comme statut de
l'intégration.

Après l'enregistrement, ouvrez l'onglet **Découverte** de l'intégration et
ajoutez l'appareil de collecte.

## Appareil

| Fonctionnalité              | Type            | Valeur                                |
| --------------------------- | --------------- | ------------------------------------- |
| Prochaine collecte          | texte           | « jeudi 17 décembre »                 |
| Jours avant la collecte     | durée, en jours | 0 le jour de la collecte, 1 la veille |
| Déchets du prochain passage | texte           | « Déchets, Bac vert »                 |

L'appareil appartient à la ville (le service ReCollect), pas à l'adresse :
changer d'adresse dans la même ville garde l'appareil, son historique et vos
scènes. Sans collecte dans les 60 prochains jours, les deux textes indiquent
« Aucune collecte prévue » et le nombre de jours n'est plus mis à jour.

## Widget de tableau de bord

**Collectes des déchets** liste les prochains jours de collecte, un par ligne :
la date, « demain » ou « dans 8 jours », et les déchets collectés. Aujourd'hui
et demain sont en orange. Ses réglages : le nombre de collectes affichées (3, 5
ou 10), et l'affichage du nom de l'appareil et du compte à rebours.

## Déclencheur de scène

**Collecte des déchets demain** se déclenche une fois par collecte, la veille, à
l'heure du rappel. Si Gladys ou l'intégration démarre plus tard dans la
soirée, il se déclenche au démarrage ; il ne se déclenche jamais deux fois pour
la même collecte, même après un redémarrage. Il transmet aux actions de la
scène :

- **Déchets collectés** : « Déchets, Bac vert » ;
- **Date (AAAA-MM-JJ)** : le jour de la collecte ;
- **Phrase de rappel** : « Collecte des déchets demain : Déchets, Bac vert. »,
  dans la langue de la configuration.

## Action de scène

**Prochaine collecte des déchets** donne :

- **Phrase** : « Prochaine collecte des déchets demain (jeudi 17 décembre) : Bac
  vert. » ;
- **Date (AAAA-MM-JJ)**, **Déchets collectés** ;
- **Jours restants** : un nombre, -1 sans collecte dans les 60 prochains jours.

Faites-la suivre d'un « Continuer seulement si » sur les jours restants pour
n'agir que certains jours.

## Exemples de scènes

- Chaque veille au soir : déclencheur « Collecte des déchets demain », puis
  envoi d'un message avec la phrase de rappel à la famille.
- Chaque matin à 7 heures : action « Prochaine collecte des déchets »,
  « Continuer seulement si » les jours restants valent 0, puis lecture de la
  phrase sur une enceinte.
- Semaine du bac vert : déclencheur « Collecte des déchets demain », puis un
  message qui reprend les déchets collectés, pour voir d'un coup d'œil quels
  bacs sortir.

## Données et rafraîchissement

- Le calendrier est lu sur l'API publique de ReCollect toutes les quelques
  heures (une requête), 60 jours à l'avance, puis une heure plus tard après un
  échec. Le lieu est trouvé une fois (deux requêtes de plus au maximum), et de
  nouveau quand la configuration change. Gardez un intervalle raisonnable :
  l'API est gratuite et partagée par toutes les villes qui l'utilisent.
- Les jours restants et le rappel sont calculés chaque minute à partir du
  calendrier gardé, sans requête, dans le fuseau horaire de Gladys.
- Seules les collectes sont gardées : les jours d'apport, les événements en
  déchèterie et les jours fériés n'en sont pas. Une collecte décalée par un
  jour férié apparaît à son nouveau jour, tel que votre ville le publie.
- L'intégration ne stocke que la date du dernier rappel lancé, dans son volume
  `/data`. Votre adresse, ou à défaut les coordonnées de votre maison (arrondies à 10 m
  environ), n'est envoyée à ReCollect que pour trouver votre lieu.

## Dépannage

- **« ReCollect ne connaît aucune zone … »** : vérifiez l'orthographe sur la
  page du calendrier de votre ville, ou utilisez les identifiants de lieu et de
  service.
- **« Aucune adresse ne correspond à … »** : indiquez seulement le numéro et le
  nom de la rue, sans la ville, la province ni le code postal.
- **« ReCollect n'a pas de calendrier de collecte pour ce lieu et ce
  service »** : l'adresse ou la maison est hors de la zone desservie ; vérifiez
  la position de votre maison dans Gladys.
- **L'appareil n'est pas dans l'onglet Découverte** : lancez **Tester la
  configuration** et lisez le message.
- Logs : dans Gladys, Intégrations → ReCollect Waste → Logs. Réglez
  `LOG_LEVEL=debug` pour une ligne par lecture.

## Limites

- Un seul lieu par intégration.
- Le calendrier est celui que la ville publie dans ReCollect : un changement
  non annoncé arrive dans Gladys à la lecture suivante.
- Les noms des déchets sont ceux de la ville ; ReCollect n'a pas de noms en
  allemand.
- Sans lien avec ReCollect Systems ni avec les villes qui l'utilisent.

## Crédits

- [ReCollect](https://recollect.net), dont cette intégration lit l'API
  publique.
- L'intégration Home Assistant `recollect_waste` et la bibliothèque
  [aiorecollect](https://github.com/bachya/aiorecollect) d'Aaron Bach (MIT),
  qui ont montré comment lire les événements.
- Construite avec le
  [SDK d'intégration Gladys](https://github.com/GladysAssistant/integration-sdk-js).
