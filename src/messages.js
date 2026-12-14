// -----------------------------------------------------------------------------
// Texts sent from the container (feature names, action messages, widget
// contents, scene outputs, connection status), in the four languages of the
// Gladys interface. Entries are strings or functions of one parameter object.
// German says "du", Spanish "usted". The waste type names come from ReCollect,
// in the configured language when the city translates them.
// -----------------------------------------------------------------------------

export const INIT_FAILED = {
  en: 'Initialization failed, check the integration logs.',
  fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
  de: 'Initialisierung fehlgeschlagen, sieh dir die Protokolle der Integration an.',
  es: 'La inicialización ha fallado, consulte los registros de la integración.',
};

// Feature names, frozen when the device is created (configured language).
export const NAMES = {
  en: {
    next_date: 'Next collection',
    days_left: 'Days until the collection',
    next_types: 'Waste collected next',
  },
  fr: {
    next_date: 'Prochaine collecte',
    days_left: 'Jours avant la collecte',
    next_types: 'Déchets du prochain passage',
  },
  de: {
    next_date: 'Nächste Abholung',
    days_left: 'Tage bis zur Abholung',
    next_types: 'Nächste Abfallarten',
  },
  es: {
    next_date: 'Próxima recogida',
    days_left: 'Días hasta la recogida',
    next_types: 'Residuos de la próxima recogida',
  },
};

// Texts of the states, the widget, the scene action and the trigger.
export const TEXT = {
  en: {
    deviceName: ({ place }) => `Waste collection – ${place}`,
    none: 'No collection scheduled',
    today: 'today',
    tomorrow: 'tomorrow',
    inDays: ({ count }) => `in ${count} days`,
    sentence: ({ when, date, types }) => `Next waste collection ${when} (${date}): ${types}.`,
    sentenceNone: ({ days }) => `No waste collection scheduled in the next ${days} days.`,
    reminder: ({ types }) => `Waste collection tomorrow: ${types}.`,
    notRead: 'Collections not read yet: try again in a minute.',
    noDevice: 'Add the collection device in the Discover tab of the integration to show it here.',
    gone: 'This collection device no longer exists.',
    hidden: ({ count }) => `${count} more collection${count === 1 ? '' : 's'} not shown.`,
  },
  fr: {
    deviceName: ({ place }) => `Collecte des déchets – ${place}`,
    none: 'Aucune collecte prévue',
    today: "aujourd'hui",
    tomorrow: 'demain',
    inDays: ({ count }) => `dans ${count} jours`,
    sentence: ({ when, date, types }) =>
      `Prochaine collecte des déchets ${when} (${date}) : ${types}.`,
    sentenceNone: ({ days }) =>
      `Aucune collecte des déchets prévue dans les ${days} prochains jours.`,
    reminder: ({ types }) => `Collecte des déchets demain : ${types}.`,
    notRead: 'Collectes pas encore lues : réessayez dans une minute.',
    noDevice:
      "Ajoutez l'appareil de collecte dans l'onglet Découverte de l'intégration pour l'afficher ici.",
    gone: "Cet appareil de collecte n'existe plus.",
    hidden: ({ count }) =>
      `${count} autre${count > 1 ? 's' : ''} collecte${count > 1 ? 's' : ''} non affichée${count > 1 ? 's' : ''}.`,
  },
  de: {
    deviceName: ({ place }) => `Müllabfuhr – ${place}`,
    none: 'Keine Abholung geplant',
    today: 'heute',
    tomorrow: 'morgen',
    inDays: ({ count }) => `in ${count} Tagen`,
    sentence: ({ when, date, types }) => `Nächste Müllabfuhr ${when} (${date}): ${types}.`,
    sentenceNone: ({ days }) => `Keine Müllabfuhr in den nächsten ${days} Tagen geplant.`,
    reminder: ({ types }) => `Morgen ist Müllabfuhr: ${types}.`,
    notRead: 'Abholungen noch nicht gelesen: versuch es in einer Minute erneut.',
    noDevice:
      'Füge das Abholgerät im Tab „Entdecken“ der Integration hinzu, um es hier anzuzeigen.',
    gone: 'Dieses Abholgerät existiert nicht mehr.',
    hidden: ({ count }) =>
      `${count} weitere ${count === 1 ? 'Abholung' : 'Abholungen'} nicht angezeigt.`,
  },
  es: {
    deviceName: ({ place }) => `Recogida de residuos – ${place}`,
    none: 'Ninguna recogida prevista',
    today: 'hoy',
    tomorrow: 'mañana',
    inDays: ({ count }) => `dentro de ${count} días`,
    sentence: ({ when, date, types }) =>
      `Próxima recogida de residuos ${when} (${date}): ${types}.`,
    sentenceNone: ({ days }) =>
      `Ninguna recogida de residuos prevista en los próximos ${days} días.`,
    reminder: ({ types }) => `Mañana hay recogida de residuos: ${types}.`,
    notRead: 'Recogidas aún no leídas: vuelva a intentarlo dentro de un minuto.',
    noDevice:
      'Añada el dispositivo de recogida en la pestaña Descubrir de la integración para mostrarlo aquí.',
    gone: 'Este dispositivo de recogida ya no existe.',
    hidden: ({ count }) =>
      `${count} recogida${count === 1 ? '' : 's'} más no mostrada${count === 1 ? '' : 's'}.`,
  },
};

// Problems with the configuration or ReCollect: connection status, action
// errors (red) and the status report.
export const PROBLEMS = {
  en: {
    noArea:
      'Enter the ReCollect area of your city (for example Vancouver), or a service ID, in the configuration.',
    noPlace:
      'Enter your address, locate your house in Gladys, or enter a place ID in the configuration.',
    addressNeedsArea: 'An address is searched within an area: enter the ReCollect area too.',
    areaNotFound: ({ area }) =>
      `ReCollect knows no area named "${area}": check the spelling, or use the place and service IDs.`,
    addressNotFound: ({ address }) =>
      `No address matching "${address}" in this area: try the street number and name only.`,
    notServed:
      'ReCollect has no collection calendar for this place and service: is the address inside the area?',
    unavailable: ({ error }) => `ReCollect cannot be reached (${error}).`,
  },
  fr: {
    noArea:
      'Indiquez la zone ReCollect de votre ville (par exemple Vancouver), ou un identifiant de service, dans la configuration.',
    noPlace:
      'Indiquez votre adresse, localisez votre maison dans Gladys, ou indiquez un identifiant de lieu dans la configuration.',
    addressNeedsArea: 'Une adresse se cherche dans une zone : indiquez aussi la zone ReCollect.',
    areaNotFound: ({ area }) =>
      `ReCollect ne connaît aucune zone « ${area} » : vérifiez l'orthographe, ou utilisez les identifiants de lieu et de service.`,
    addressNotFound: ({ address }) =>
      `Aucune adresse ne correspond à « ${address} » dans cette zone : essayez le numéro et le nom de la rue seuls.`,
    notServed:
      "ReCollect n'a pas de calendrier de collecte pour ce lieu et ce service : l'adresse est-elle dans la zone ?",
    unavailable: ({ error }) => `ReCollect est injoignable (${error}).`,
  },
  de: {
    noArea:
      'Gib in der Konfiguration das ReCollect-Gebiet deiner Stadt (zum Beispiel Vancouver) oder eine Service-ID an.',
    noPlace:
      'Gib deine Adresse an, verorte dein Haus in Gladys oder gib in der Konfiguration eine Orts-ID an.',
    addressNeedsArea:
      'Eine Adresse wird in einem Gebiet gesucht: gib auch das ReCollect-Gebiet an.',
    areaNotFound: ({ area }) =>
      `ReCollect kennt kein Gebiet „${area}“: prüfe die Schreibweise oder nutze die Orts- und Service-ID.`,
    addressNotFound: ({ address }) =>
      `Keine Adresse passt zu „${address}“ in diesem Gebiet: versuch es nur mit Hausnummer und Straße.`,
    notServed:
      'ReCollect hat für diesen Ort und Service keinen Abfuhrkalender: liegt die Adresse im Gebiet?',
    unavailable: ({ error }) => `ReCollect ist nicht erreichbar (${error}).`,
  },
  es: {
    noArea:
      'Indique en la configuración el área ReCollect de su ciudad (por ejemplo Vancouver) o un ID de servicio.',
    noPlace:
      'Indique su dirección, ubique su casa en Gladys o indique un ID de lugar en la configuración.',
    addressNeedsArea:
      'Una dirección se busca dentro de un área: indique también el área ReCollect.',
    areaNotFound: ({ area }) =>
      `ReCollect no conoce ningún área «${area}»: compruebe la ortografía o use los ID de lugar y de servicio.`,
    addressNotFound: ({ address }) =>
      `Ninguna dirección coincide con «${address}» en esta área: pruebe solo con el número y la calle.`,
    notServed:
      'ReCollect no tiene calendario de recogida para este lugar y servicio: ¿está la dirección dentro del área?',
    unavailable: ({ error }) => `No se puede contactar con ReCollect (${error}).`,
  },
};

// Answers of the configuration actions.
export const REPORTS = {
  en: {
    place: ({ name }) => `Place: ${name}.`,
    ids: ({ placeId, serviceId }) => `Place ID ${placeId}, service ID ${serviceId}.`,
    next: ({ count }) => `Next ${count} collection${count === 1 ? '' : 's'}:`,
    row: ({ date, types }) => `■ ${date}: ${types}`,
    none: ({ days }) => `No collection scheduled in the next ${days} days.`,
    read: ({ age }) => `Calendar read ${age} min ago.`,
    found: ({ count }) => `${count} address${count === 1 ? '' : 'es'} found:`,
    match: ({ name, placeId, serviceId }) => `■ ${name}: place ${placeId}, service ${serviceId}`,
    copy: 'Copy yours into the Address field of the configuration (or its place ID), then save.',
  },
  fr: {
    place: ({ name }) => `Lieu : ${name}.`,
    ids: ({ placeId, serviceId }) =>
      `Identifiant de lieu ${placeId}, identifiant de service ${serviceId}.`,
    next: ({ count }) => (count === 1 ? 'Prochaine collecte :' : `${count} prochaines collectes :`),
    row: ({ date, types }) => `■ ${date} : ${types}`,
    none: ({ days }) => `Aucune collecte prévue dans les ${days} prochains jours.`,
    read: ({ age }) => `Calendrier lu il y a ${age} min.`,
    found: ({ count }) =>
      `${count} adresse${count > 1 ? 's' : ''} trouvée${count > 1 ? 's' : ''} :`,
    match: ({ name, placeId, serviceId }) => `■ ${name} : lieu ${placeId}, service ${serviceId}`,
    copy: 'Recopiez la vôtre dans le champ Adresse de la configuration (ou son identifiant de lieu), puis enregistrez.',
  },
  de: {
    place: ({ name }) => `Ort: ${name}.`,
    ids: ({ placeId, serviceId }) => `Orts-ID ${placeId}, Service-ID ${serviceId}.`,
    next: ({ count }) => (count === 1 ? 'Nächste Abholung:' : `Die nächsten ${count} Abholungen:`),
    row: ({ date, types }) => `■ ${date}: ${types}`,
    none: ({ days }) => `Keine Abholung in den nächsten ${days} Tagen geplant.`,
    read: ({ age }) => `Kalender vor ${age} Min. gelesen.`,
    found: ({ count }) => `${count} ${count === 1 ? 'Adresse' : 'Adressen'} gefunden:`,
    match: ({ name, placeId, serviceId }) => `■ ${name}: Ort ${placeId}, Service ${serviceId}`,
    copy: 'Übernimm deine Adresse ins Feld „Adresse“ der Konfiguration (oder ihre Orts-ID) und speichere.',
  },
  es: {
    place: ({ name }) => `Lugar: ${name}.`,
    ids: ({ placeId, serviceId }) => `ID de lugar ${placeId}, ID de servicio ${serviceId}.`,
    next: ({ count }) => (count === 1 ? 'Próxima recogida:' : `Próximas ${count} recogidas:`),
    row: ({ date, types }) => `■ ${date}: ${types}`,
    none: ({ days }) => `Ninguna recogida prevista en los próximos ${days} días.`,
    read: ({ age }) => `Calendario leído hace ${age} min.`,
    found: ({ count }) =>
      `${count} dirección${count === 1 ? '' : 'es'} encontrada${count === 1 ? '' : 's'}:`,
    match: ({ name, placeId, serviceId }) => `■ ${name}: lugar ${placeId}, servicio ${serviceId}`,
    copy: 'Copie la suya en el campo Dirección de la configuración (o su ID de lugar) y guarde.',
  },
};

// Locales of the dates shown.
export const LOCALES = { en: 'en-US', fr: 'fr-FR', de: 'de-DE', es: 'es-ES' };

/** One text of a table, in a language (English when missing). */
export function say(table, language, key, params = {}) {
  const entry = table[language]?.[key] ?? table.en[key];
  return typeof entry === 'function' ? entry(params) : entry;
}

/** The same text in every language of the table: `{ en, fr, de, es }`. */
export function render(table, key, params = {}) {
  return Object.fromEntries(
    Object.keys(table).map((language) => [language, say(table, language, key, params)]),
  );
}

/** Joins rendered messages (or plain strings), language by language, one per line. */
export function lines(...messages) {
  const languages = Object.keys(messages.find((m) => typeof m === 'object' && m) ?? { en: '' });
  return Object.fromEntries(
    languages.map((language) => [
      language,
      messages
        .filter((message) => message !== null && message !== undefined)
        .map((message) => (typeof message === 'string' ? message : message[language]))
        .join('\n'),
    ]),
  );
}
